import type { InStatement } from "@libsql/client";
import { addDays, featureToday } from "../feature-dates";

function rankings(today: string, period: number): InStatement {
  return {
    sql: `WITH activity AS (
      SELECT pr.project_id,c.sha,c.day,a.id AS author_id
      FROM public_project_repos pr
      JOIN repository_commits rc ON rc.repository_id = pr.repo AND rc.on_branch = 1
      JOIN github_commits c ON c.sha = rc.sha
      LEFT JOIN github_accounts a ON a.id=c.author_id AND a.login NOT LIKE '%[bot]'
      WHERE c.day BETWEEN ?1 AND ?3
    ), current_period AS (
      SELECT * FROM activity WHERE day >= ?2
    ), counts AS (
      SELECT project_id,count(DISTINCT sha) AS n,count(DISTINCT day) AS days,
        count(DISTINCT author_id) AS people
      FROM current_period GROUP BY project_id
    ), authors AS (
      SELECT author_id,count(DISTINCT sha) AS n,count(DISTINCT day) AS days,
        count(DISTINCT project_id) AS projects
      FROM current_period WHERE author_id IS NOT NULL GROUP BY author_id
    )
    UPDATE activity_summary SET stats = json_set(stats, '$.windows.${period}', json_object(
      'active', (SELECT count(*) FROM counts),
      'unique', (SELECT count(*) FROM authors),
      'total', (SELECT count(DISTINCT sha) FROM current_period),
      'previous', (SELECT json_object('active',count(DISTINCT project_id),
        'unique',count(DISTINCT author_id),'total',count(DISTINCT sha)) FROM activity WHERE day < ?2),
      'contributors', (SELECT json_group_array(json_object('personId',person_id,'login',login,'avatar',avatar_url,'count',n,
          'days',days,'projects',projects))
        FROM (SELECT person_id,login,avatar_url,n,days,projects FROM authors JOIN github_accounts ON id = author_id
          LEFT JOIN public_github_builders ON github_id=author_id
          ORDER BY n DESC,login LIMIT 10)),
      'topProjects', (SELECT json_group_array(json_object('id',project_id,'name',name,'category',category,
          'count',n,'days',days,'people',people))
        FROM (SELECT counts.*,name,category FROM counts JOIN projects ON id=project_id ORDER BY n DESC,project_id LIMIT 10))
    ))`,
    args: [addDays(today, 1 - 2 * period), addDays(today, 1 - period), today],
  };
}

function trending(today: string, period: number): InStatement {
  // Require actual observations for every linked repo on both dates.
  return {
    sql: `WITH growth AS (
      SELECT pr.project_id, sum(d.stars - baseline.stars) AS gain
      FROM public_project_repos pr
      LEFT JOIN repository_daily d ON d.repository_id = pr.repo AND d.day = ?
      LEFT JOIN repository_daily baseline ON baseline.repository_id = pr.repo AND baseline.day = ?
      GROUP BY pr.project_id HAVING count(d.stars - baseline.stars) = count(*)
    )
    UPDATE activity_summary SET stats = json_set(stats,'$.growth.${period}',
      CASE WHEN EXISTS(SELECT 1 FROM growth) THEN
        json((SELECT json_group_array(json_object('id',project_id,'name',name,'category',category,'count',gain))
          FROM (SELECT * FROM growth JOIN projects ON id=project_id WHERE gain > 0 ORDER BY gain DESC,project_id LIMIT 5)))
      ELSE NULL END)`,
    args: [today, addDays(today, -period)],
  };
}

// Published together so feed pages and rankings always describe the same sync.
export function activityStatements(synced: string): InStatement[] {
  const today = featureToday(new Date(synced));
  return [
    "DELETE FROM contributor_daily",
    `INSERT INTO contributor_daily(author_id, day, commits)
      SELECT c.author_id,c.day,count(*) FROM public_commits
      JOIN github_commits c USING(sha) JOIN github_accounts a ON c.author_id = a.id
      WHERE a.login NOT LIKE '%[bot]' GROUP BY c.author_id,c.day`,
    "DELETE FROM activity_feed",
    {
      sql: `WITH tips AS (
        SELECT pr.project_id, pr.repo, a.head_sha, r.latest_commit_at,
          row_number() OVER(PARTITION BY pr.project_id ORDER BY r.latest_commit_at DESC,pr.repo) AS pos
        FROM public_project_repos pr JOIN repositories r ON r.id = pr.repo
        LEFT JOIN repository_activity a ON a.repository_id = pr.repo
        WHERE r.latest_commit_at IS NOT NULL
      ), recent AS (
        SELECT pr.project_id,c.sha,min(pr.repo) AS repo,c.committed_at
        FROM public_project_repos pr JOIN repository_commits rc ON rc.repository_id = pr.repo AND rc.on_branch = 1
        JOIN github_commits c ON c.sha = rc.sha
        WHERE c.day BETWEEN ? AND ? GROUP BY pr.project_id,c.sha
      ), extras AS (
        SELECT r.*,row_number() OVER(PARTITION BY r.project_id ORDER BY r.committed_at DESC,r.sha) AS pos
        FROM recent r JOIN tips t ON t.project_id = r.project_id AND t.pos = 1
        WHERE r.sha IS NOT t.head_sha
      )
      INSERT INTO activity_feed(project_id,committed_at,preview)
      SELECT t.project_id,t.latest_commit_at,json_object(
        'latest',json_object('date',t.latest_commit_at,'repo',t.repo,'sha',c.sha,'message',c.message,'login',a.login,'avatar',a.avatar_url),
        'count',(SELECT count(*) FROM recent WHERE project_id = t.project_id),
        'more',(SELECT json_group_array(json_object('date',x.committed_at,'repo',x.repo,'sha',x.sha,'message',x.message,'login',x.login))
          FROM (SELECT e.*,m.message,u.login FROM extras e JOIN github_commits m ON m.sha = e.sha
            LEFT JOIN github_accounts u ON u.id = m.author_id
            WHERE e.project_id = t.project_id AND e.pos <= 4 ORDER BY e.pos) x)
      )
      FROM tips t LEFT JOIN github_commits c ON c.sha = t.head_sha
      LEFT JOIN github_accounts a ON a.id = c.author_id WHERE t.pos = 1`,
      args: [addDays(today, -29), today],
    },
    {
      sql: `UPDATE activity_summary SET revision = revision + 1, synced_at = ?,
        stats = json_object('today', ?, 'windows',json('{}'),'growth',json('{}'),
          'dailyAuthors',(SELECT json_group_object(day,n) FROM (
            SELECT day,count(*) AS n FROM contributor_daily WHERE day BETWEEN ? AND ? GROUP BY day)),
          'dailyProjects',(SELECT json_group_object(day,n) FROM (
            SELECT c.day,count(DISTINCT pr.project_id) AS n FROM public_project_repos pr
            JOIN repository_commits rc ON rc.repository_id=pr.repo AND rc.on_branch=1
            JOIN github_commits c ON c.sha=rc.sha WHERE c.day BETWEEN ? AND ? GROUP BY c.day)),
          'daily',(SELECT json_group_object(day,n) FROM (
            SELECT day,count(*) AS n FROM public_commits JOIN github_commits USING(sha)
            WHERE day BETWEEN ? AND ? GROUP BY day)))`,
      args: [
        synced,
        today,
        addDays(today, -89),
        today,
        addDays(today, -89),
        today,
        addDays(today, -364),
        today,
      ],
    },
    ...[7, 30, 90].map((period) => rankings(today, period)),
    ...[7, 30].map((period) => trending(today, period)),
  ];
}
