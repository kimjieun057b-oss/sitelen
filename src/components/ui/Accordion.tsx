"use client";

import type { ReactNode } from "react";

type AccordionItem = {
  id: string;
  title: string;
  content: ReactNode;
};

type AccordionProps = {
  items: AccordionItem[];
  openIds?: string[];
  onToggle?: (id: string) => void;
};

export default function Accordion({ items, openIds = [], onToggle }: AccordionProps) {
  return (
    <div>
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        return (
          <div key={item.id}>
            <button type="button" aria-expanded={isOpen} onClick={() => onToggle?.(item.id)}>
              {item.title}
            </button>
            {isOpen && <div>{item.content}</div>}
          </div>
        );
      })}
    </div>
  );
}
