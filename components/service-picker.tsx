"use client";

import { useState } from "react";
import { serviceArt } from "@/components/art/service-art";
import { services } from "@/lib/content";

export function ServicePicker() {
  const [{ current, previous }, setPicked] = useState({ current: 0, previous: -1 });
  const pick = (i: number) => {
    if (i !== current) setPicked({ current: i, previous: current });
  };

  return (
    <div className="mt-14 grid items-start gap-[clamp(32px,6vw,96px)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,.9fr)]">
      <ul className="picker">
        {services.map((service, i) => (
          <li key={service.id} className={i === current ? "open" : undefined}>
            <button
              type="button"
              aria-expanded={i === current}
              aria-controls={`service-${service.id}`}
              onClick={() => pick(i)}
            >
              {service.name}
              <i />
            </button>
            <div className="more" id={`service-${service.id}`}>
              <div>
                <p className="max-w-[52ch] pb-2.5">{service.text}</p>
                <p className="text-mut max-w-[52ch] pb-4">{service.result}</p>
                <a className="link" href={service.path}>
                  {service.name} in detail
                </a>
                <div className="h-4.5" />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="lensbox" aria-hidden="true" data-moves="">
        {services.map(({ id }, i) => {
          const Art = serviceArt[id];
          return (
            <div key={id} className={i === current ? "on" : i === previous ? "was" : undefined}>
              <Art />
            </div>
          );
        })}
      </div>
    </div>
  );
}
