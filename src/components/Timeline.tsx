import type { TimelineColumn } from "@shared/types";
import { MaskIcon } from "./bits";

export function Timeline({
  columns,
  facilitator = false,
  onMove,
}: {
  columns: TimelineColumn[];
  facilitator?: boolean;
  onMove?: (noteId: string, bucketKey: string) => void;
}) {
  return (
    <section className="timeline" data-testid="timeline" aria-label="Timeline for this period">
      {columns.map((column) => (
        <div
          key={column.key}
          className="timeline-col"
          onDragOver={(event) => {
            if (facilitator) event.preventDefault();
          }}
          onDrop={(event) => {
            const noteId = event.dataTransfer.getData("text/plain");
            if (facilitator && noteId && onMove) onMove(noteId, column.key);
          }}
        >
          <h3>{column.label}</h3>
          <p>{column.summary}</p>
          {column.milestones.map((item) => (
            <p key={item.id} className="milestone" data-testid="milestone">{item.title}</p>
          ))}
          {column.notes.map((note) => (
            <article
              key={note.id}
              className="note-card"
              data-testid="timeline-note"
              draggable={facilitator}
              onDragStart={(event) => event.dataTransfer.setData("text/plain", note.id)}
            >
              <p>{note.body}</p>
              <div className="note-meta">
                {note.anonymous ? (
                  <span className="chip chip-anon"><MaskIcon /> Anonymous</span>
                ) : (
                  <span className="chip">{note.authorName}</span>
                )}
                {facilitator && onMove ? (
                  <label className="sr-only">
                    Move note
                    <select
                      data-testid="move-note"
                      value={column.key}
                      onChange={(event) => onMove(note.id, event.target.value)}
                    >
                      {columns.map((option) => (
                        <option key={option.key} value={option.key}>{option.label}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ))}
    </section>
  );
}
