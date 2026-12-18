import { useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, ChevronRight, RotateCcw, X } from "lucide-react";
import type { Channel } from "@/lib/channels";
import { dashboard } from "@/lib/dashboard";

export function Portrait({ index }: { index: number }) {
  const x = (index % 3) * 50;
  const y = Math.floor(index / 3) * 50;
  return <span aria-hidden className="portrait" style={{ backgroundPosition: x + "% " + y + "%" }} />;
}

export function ChannelPreview({ channel, children, className }: {
  channel: Channel;
  children: ReactNode;
  className: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const correct = answer === channel.answer;

  return (
    <>
      <button className={className} aria-haspopup="dialog" onClick={() => dialog.current?.showModal()}>
        {children}
      </button>
      <dialog ref={dialog} className="lesson" aria-label={channel.topic + " lesson preview"}
        onClose={() => setAnswer(null)} onClick={(event) => {
          if (event.target === event.currentTarget) dialog.current?.close();
        }}>
        <div className="p-5 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <p className="eyebrow">Sample lesson · {channel.category}</p>
            <button className="icon-btn" aria-label="Close lesson" onClick={() => dialog.current?.close()}><X size={19} /></button>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="size-12 shrink-0 overflow-hidden rounded-full" style={{ backgroundColor: channel.color }}>
              <Portrait index={channel.portrait} />
            </span>
            <div>
              <h2 className="text-xl font-bold tracking-tight sm:text-2xl">{channel.topic}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{channel.teacher} · {channel.subject}</p>
            </div>
          </div>
          <p className="my-5 leading-7 text-muted-foreground">{channel.lesson}</p>
          <fieldset className="border-t pt-5">
            <legend className="float-left mb-4 w-full font-bold">{channel.question}</legend>
            <div className="clear-both flex flex-wrap gap-2">
              {channel.choices.map((choice, i) => (
                <button key={choice} onClick={() => setAnswer(i)} aria-pressed={answer === i}
                  className="min-h-11 flex-1 rounded-xl border px-3 text-sm font-bold hover:border-primary aria-pressed:bg-foreground aria-pressed:text-white">
                  {choice}
                </button>
              ))}
            </div>
            <div role="status">
              {answer !== null && (
                <p className="mt-4 flex gap-2 rounded-xl bg-secondary p-4 text-sm leading-6">
                  {correct ? <Check className="shrink-0 text-primary" /> : <RotateCcw className="shrink-0" size={20} />}
                  {correct ? "Correct! " + channel.solution : "Try again. " + channel.lesson.split(". ")[0] + "."}
                </p>
              )}
            </div>
          </fieldset>
          <div className="mt-6 flex flex-wrap items-center gap-5">
            <a className="btn btn-primary" href={dashboard.signup}>Sign up <ArrowRight size={17} /></a>
            <a href={dashboard.login} className="text-sm font-bold text-primary hover:underline">Log in</a>
          </div>
        </div>
      </dialog>
    </>
  );
}

export function ChannelCard({ channel }: { channel: Channel }) {
  return (
    <ChannelPreview channel={channel} className="channel group">
      <span className="cover" style={{ backgroundColor: channel.color, color: channel.ink }}>
        <span className="cover-label">{channel.category}</span>
        <strong>{channel.subject}</strong>
        <span className="cover-symbol" aria-hidden>{channel.symbol}</span>
        <Portrait index={channel.portrait} />
      </span>
      <span className="mt-4 flex items-center justify-between gap-2">
        <strong className="text-[17px] leading-snug tracking-tight group-hover:text-primary">{channel.name}</strong>
        <ChevronRight size={18} className="shrink-0" />
      </span>
      <span className="mt-1 block text-sm text-muted-foreground">{channel.teacher}</span>
    </ChannelPreview>
  );
}
