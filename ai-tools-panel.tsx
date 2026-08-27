"use client";

import { useEffect, useState } from "react";
import { Copy } from "lucide-react";
import type { CVRecord } from "@/types/cv";
import { cvToPlainText } from "@/lib/cv/defaults";
import { callAI, fetchAIStatus } from "@/lib/ai/client";
import { Button } from "@/components/ui/button";
import { TextArea } from "@/components/ui/inputs";
import { useToast } from "@/components/ui/toast";
import { AIConfigNotice } from "@/components/editor/ai-action";

export function AIToolsPanel({ record }: { record: CVRecord }) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    void fetchAIStatus().then(setConfigured);
  }, []);

  const rewrite = async () => {
    if (!input.trim()) {
      toast("Paste the text you want rewritten.", "error");
      return;
    }
    setBusy("rewrite");
    const response = await callAI({ task: "rewrite", input });
    setBusy(null);
    if (response.ok && response.result.kind === "text") {
      setOutput(response.result.text);
      return;
    }
    if (!response.ok) {
      if (response.code === "missing_key") setConfigured(false);
      toast(response.message, "error");
    }
  };

  const suggestSkills = async () => {
    setBusy("skills");
    const response = await callAI({ task: "suggest_skills", cvText: cvToPlainText(record) });
    setBusy(null);
    if (response.ok && response.result.kind === "list") {
      setSkills(response.result.items);
      return;
    }
    if (!response.ok) {
      if (response.code === "missing_key") setConfigured(false);
      toast(response.message, "error");
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied.", "success");
    } catch {
      toast("Your browser blocked clipboard access.", "error");
    }
  };

  return (
    <div className="space-y-5 p-4">
      <div>
        <h2 className="text-[20px] font-semibold tracking-tight text-ink">AI tools</h2>
        <p className="mt-1 max-w-[62ch] text-[14px] text-ink-2">
          Requests run on the server with the key from{" "}
          <code className="font-mono text-[13px]">AI_API_KEY</code>. Nothing is sent anywhere until
          you press a button.
        </p>
      </div>

      {configured === false ? <AIConfigNotice /> : null}
      {configured === true ? (
        <p className="text-[13px] text-success">AI provider configured and reachable.</p>
      ) : null}

      <TextArea
        label="Rewrite text professionally"
        rows={5}
        value={input}
        placeholder="Paste a bullet, a cover letter line, or a paragraph."
        onChange={(e) => setInput(e.target.value)}
      />
      <Button variant="primary" onClick={() => void rewrite()} loading={busy === "rewrite"}>
        Rewrite
      </Button>

      {output ? (
        <div className="rounded-[6px] border border-line p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="max-w-[64ch] text-[14px] leading-relaxed text-ink">{output}</p>
            <Button size="sm" variant="ghost" onClick={() => void copy(output)}>
              <Copy size={14} />
              Copy
            </Button>
          </div>
        </div>
      ) : null}

      <div className="border-t border-line pt-5">
        <h3 className="text-[15px] font-medium text-ink">Skill suggestions</h3>
        <p className="mt-1 max-w-[62ch] text-[14px] text-ink-2">
          Reads your experience and projects, then proposes skills you have not listed.
        </p>
        <Button className="mt-3" onClick={() => void suggestSkills()} loading={busy === "skills"}>
          Suggest skills
        </Button>
        {skills.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {skills.map((s) => (
              <li
                key={s}
                className="rounded-[4px] border border-line px-2 py-0.5 text-[13px] text-ink-2"
              >
                {s}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
