import { Input } from "@/components/ui/controls/input";
import { DashboardForm } from "./form";

export function NewTeam({
  claim,
  fromSubmission,
}: {
  claim?: string;
  fromSubmission?: boolean;
}) {
  return (
    <DashboardForm
      action="create-team"
      label="Create Team"
      fields={fromSubmission ? { from: "submit" } : { claim: claim ?? "" }}
    >
      <label className="block font-medium">
        Team Name
        <Input
          name="name"
          className="mt-2 h-11 bg-card text-base font-normal md:text-sm"
          required
          maxLength={80}
        />
      </label>
      <p className="text-muted-foreground">
        Working solo? You can use your own name and invite teammates later.
      </p>
    </DashboardForm>
  );
}
