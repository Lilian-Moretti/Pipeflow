"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createActivity } from "@/lib/supabase/activities";
import type { ActivityType } from "@/types/activity";

const typeLabels: Record<ActivityType, string> = {
  ligacao: "Ligação",
  email: "E-mail",
  reuniao: "Reunião",
  nota: "Nota",
};

export function ActivityForm({
  workspaceId,
  leadId,
}: {
  workspaceId: string;
  leadId: string;
}) {
  const router = useRouter();
  const [type, setType] = useState<ActivityType>("nota");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!description.trim()) {
      setError("Descreva a atividade.");
      return;
    }

    setSubmitting(true);
    setError(undefined);
    const result = await createActivity(workspaceId, leadId, {
      type,
      description: description.trim(),
    });
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setDescription("");
    setType("nota");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-b pb-4">
      <div className="flex gap-2">
        <Select
          value={type}
          onChange={(event) => setType(event.target.value as ActivityType)}
          className="w-40"
        >
          {Object.entries(typeLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
        <Textarea
          placeholder="Descreva a atividade"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={1}
          className="flex-1"
        />
        <Button type="submit" disabled={submitting}>
          {submitting ? "Salvando..." : "Registrar"}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
