"use client";

import Link from "next/link";
import { useOptimistic, useState, type DragEvent } from "react";
import { activeStages, inactiveStages, stageLabels, type Stage } from "@/content/candidates";
import { StageSelect } from "./stage-select";
import { useMove } from "./use-move";

export type BoardCard = { id: string; name: string; stage: Stage; waiting: string };

export function PipelineBoard({ slug, cards, canMove }: { slug: string; cards: BoardCard[]; canMove: boolean }) {
  // Shows the move at once; if the server refuses, the reload puts the card back.
  const [shown, showMove] = useOptimistic(cards, (current, moved: { id: string; to: Stage }) =>
    current.map((card) => (card.id === moved.id ? { ...card, stage: moved.to } : card)),
  );
  const { move, error, pending } = useMove(slug, (id, to) => showMove({ id, to }));
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<Stage | null>(null);

  function drop(event: DragEvent, stage: Stage) {
    event.preventDefault();
    const card = shown.find((item) => item.id === dragging);
    setDragging(null);
    setOver(null);
    if (card && !pending) move(card.id, card.stage, stage);
  }

  const column = (stage: Stage) => {
    const inStage = shown.filter((card) => card.stage === stage);
    return (
      <section
        key={stage}
        aria-label={stageLabels[stage]}
        onDragOver={(event) => {
          if (!dragging) return;
          event.preventDefault();
          setOver(stage);
        }}
        onDrop={(event) => drop(event, stage)}
        className={`rounded-card p-3 transition-colors duration-200 ${over === stage && dragging ? "bg-lilac" : "bg-lilac/35"}`}
      >
        <h2 className="mb-2 flex items-center justify-between px-1 text-sm font-semibold">
          {stageLabels[stage]}
          <span className="rounded-full bg-petal px-2 py-0.5 text-xs">{inStage.length}</span>
        </h2>
        <ul className="min-h-6 space-y-2">
          {inStage.map((card) => (
            <li
              key={card.id}
              draggable={canMove}
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", card.id);
                setDragging(card.id);
              }}
              onDragEnd={() => {
                setDragging(null);
                setOver(null);
              }}
              className={`rounded-2xl bg-petal p-3 shadow-soft ${canMove ? "cursor-grab active:cursor-grabbing" : ""}`}
            >
              <Link href={`/candidates/${card.id}`} draggable={false} className="block text-sm font-semibold hover:underline">
                {card.name}
              </Link>
              <p className="mb-2 text-xs text-muted">{card.waiting}</p>
              {canMove && (
                <StageSelect
                  label={`Move ${card.name} to`}
                  value={card.stage}
                  disabled={pending}
                  onChange={(to) => move(card.id, card.stage, to)}
                />
              )}
            </li>
          ))}
        </ul>
      </section>
    );
  };

  return (
    <div className="space-y-8">
      {error && (
        <p role="alert" className="rounded-2xl bg-blush px-4 py-3 text-sm font-medium">
          {error}
        </p>
      )}
      <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">{activeStages.map(column)}</div>
      <div>
        <h2 className="mb-3 font-display text-xl font-semibold">Paused or closed</h2>
        <div className="grid items-start gap-3 sm:grid-cols-3">{inactiveStages.map(column)}</div>
      </div>
    </div>
  );
}
