import React, { useRef } from "react";

export default function SectionTabs({ value, onChange, items, label, idPrefix }) {
  const buttons = useRef([]);
  function navigate(event, index) {
    let next;
    if (event.key === "ArrowRight") next = (index + 1) % items.length;
    if (event.key === "ArrowLeft") next = (index + items.length - 1) % items.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = items.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    onChange(items[next].id);
    buttons.current[next]?.focus();
  }
  return <div className="section-tabs" role="tablist" aria-label={label}>
    {items.map(({ id, label: title, icon: Icon }, index) => <button
      key={id} type="button" role="tab" id={`${idPrefix}-tab-${id}`}
      aria-controls={`${idPrefix}-panel-${id}`} aria-selected={value === id}
      tabIndex={value === id ? 0 : -1} ref={node => { buttons.current[index] = node; }}
      onClick={() => onChange(id)} onKeyDown={event => navigate(event, index)}
    >{Icon && <Icon size={15} aria-hidden="true" />}<span>{title}</span></button>)}
  </div>;
}
