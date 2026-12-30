"use client";

import { useState } from "react";
import { Field } from "@/components/admin/forms/field";
import type { AdminData } from "@/components/admin/panels/shared";
import { Button } from "@/components/ui/controls/button";
import { ProfileField } from "@/components/admin/forms/profile-field";

type Builder = AdminData["builders"][number];

export function Builders({ builders }: { builders: Builder[] }) {
  const [rows, setRows] = useState<{ key: string; person?: Builder }[]>(() =>
    builders.map((person) => ({ key: person.id, person })),
  );
  return (
    <>
      <p className="text-muted-foreground">
        Builder IDs are shared across projects. Edits affect every listing for
        that person. Leave links blank when adding an existing builder to keep
        their profiles. GitHub sync can fill empty website and LinkedIn fields.
      </p>
      {rows.map(({ key, person }, index) => (
        <fieldset key={key} className="min-w-0 space-y-3 border p-4">
          <legend className="px-1 font-medium">Builder {index + 1}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {person ? (
              <div className="min-w-0 font-medium">
                Builder ID
                <div className="mt-1.5 pt-2 font-normal wrap-anywhere">
                  {person.id}
                </div>
                <input type="hidden" name="builder_id" value={person.id} />
              </div>
            ) : (
              <Field name="builder_id" label="Builder ID" required />
            )}
            <Field
              name="builder_name"
              label="Name"
              value={person?.name}
              required
            />
          </div>
          <ProfileField
            label="LinkedIn URL"
            field="linkedin_url"
            index={index}
            initial={person?.linkedin_url}
          />
          <ProfileField
            label="GitHub Profile URL"
            field="github_profile_url"
            index={index}
            initial={person?.github_profile_url}
          />
          {person?.github_profile_url && (
            <p className="text-xs text-muted-foreground">
              {person.github_id
                ? "GitHub Account Linked"
                : "Awaiting GitHub Verification"}
            </p>
          )}
          <ProfileField
            label="Personal Website Or Portfolio URL"
            field="website_url"
            index={index}
            initial={person?.website_url}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => setRows(rows.filter((row) => row.key !== key))}
          >
            Unlink Builder
          </Button>
        </fieldset>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() => setRows([...rows, { key: crypto.randomUUID() }])}
      >
        Add Builder
      </Button>
    </>
  );
}
