"use client";

import {useState,useRef,type ReactNode} from "react";

type Props = {
  topics: ReactNode;
  comments: ReactNode;
  schedule: ReactNode;
  personas: ReactNode;
  settings: ReactNode;
};

const tabs = [
  ["topics","Теми"],
  ["comments","Коментари"],
  ["schedule","График"],
  ["personas","Персонажи"],
  ["settings","Настройки"]
] as const;

export default function EditorialWorkspace(props:Props) {

  const [tab,setTab] = useState<keyof Props>("topics");
  const navigation = useRef<HTMLElement>(null);

  function choose(id:keyof Props) {
    setTab(id);
    navigation.current?.scrollIntoView({
      block:"start",
      behavior:"instant"
    });
  }

  return (
    <div className="mt-5">

      <nav
        ref={navigation}
        aria-label="Редакционно управление"
        className="sticky top-0 z-30 flex flex-wrap gap-2 rounded-xl border border-[#d9e7e9] bg-white p-3 shadow"
      >
        {tabs.map(([id,label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={()=>choose(id)}
            className={
              "rounded-lg px-4 py-3 text-sm font-bold " +
              (tab===id
                ?"bg-[#177f98] text-white"
                :"bg-[#f2f8f8] text-[#14596a]")
            }
          >
            {label}
          </button>
        ))}

        <a
          href="/admin/forum-personas/inbox"
          className="rounded-lg bg-[#f2f8f8] px-4 py-3 text-sm font-bold text-[#14596a]"
        >
          Съобщения
        </a>

        <a
          href="/admin/forum-personas/statistics"
          className="rounded-lg bg-[#f2f8f8] px-4 py-3 text-sm font-bold text-[#14596a]"
        >
          Статистика
        </a>

      </nav>

      {tabs.map(([id])=>(
        <div key={id} hidden={tab!==id}>
          {props[id]}
        </div>
      ))}

    </div>
  );
}