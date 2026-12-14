"use client";

import Image from "next/image";
import { useState } from "react";

const menu = {
  Tacos: [
    ["Huevos con papa", "Eggs, crispy potatoes, salsa verde", "$5"],
    ["Chorizo", "House chorizo, onion, cilantro", "$6"],
    ["Hongos", "Roasted mushrooms, poblano, cotija", "$5"],
  ],
  Sides: [
    ["Elote", "Grilled corn, lime, chile", "$6"],
    ["Guacamole", "Avocado, serrano, tortilla chips", "$8"],
    ["Frijoles", "Black beans, queso fresco", "$4"],
  ],
  Drinks: [
    ["Horchata", "Rice milk, cinnamon, vanilla", "$4"],
    ["Jamaica", "Hibiscus, lime, cane sugar", "$4"],
    ["Café de olla", "Coffee, cinnamon, piloncillo", "$3"],
  ],
};

export default function RestaurantPreview() {
  const [mobile, setMobile] = useState(false);
  const [category, setCategory] = useState<keyof typeof menu>("Tacos");
  const [catering, setCatering] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const tab = "px-2 py-2 font-bold aria-pressed:underline underline-offset-4 hover:underline";

  return (
    <div className="mx-auto w-full min-w-0 max-w-sm font-body text-xs text-[#293a29]" role="group" aria-label="Restaurant website preview">
      <div className="mb-3 flex justify-center gap-2 text-n-ink">
        {["Desktop", "Mobile"].map(mode => (
          <button type="button" key={mode} aria-pressed={mobile === (mode === "Mobile")}
            onClick={() => setMobile(mode === "Mobile")}
            className="flex items-center gap-2 rounded-lg px-3 py-2 font-bold aria-pressed:bg-n-ink aria-pressed:text-white hover:bg-n-purple/20">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
              {mode === "Desktop" ? <path d="M1 3h18v11H1zM10 14v3m-5 0h10" /> : <path d="M5 1h10v18H5zM9 16h2" />}
            </svg>
            {mode}
          </button>
        ))}
      </div>
      <div className={`mx-auto overflow-hidden border border-n-border bg-[#fffaf0] shadow-sm ${mobile ? "max-w-[236px] rounded-[24px] border-[5px] border-n-ink" : "rounded-xl"}`}>
        <div className="flex items-center justify-center gap-1 border-b border-n-border bg-white px-3 py-2 text-n-muted" aria-hidden="true">
          {!mobile && <span className="tracking-widest text-n-purple-dark">•••</span>}
          <span className="flex-1 text-center text-[11px]">casaluna.example/{catering ? "catering" : "menu"}</span>
        </div>
        <div className={`flex items-center justify-between px-3 py-1 ${mobile ? "flex-col" : ""}`}>
          <strong className="font-serif text-xl italic">Casa Luna</strong>
          <div>
            <button type="button" className={tab} aria-pressed={!catering} onClick={() => setCatering(false)}>Menu</button>
            <button type="button" className={tab} aria-pressed={catering} onClick={() => setCatering(true)}>Catering</button>
          </div>
        </div>
        <div className={`relative isolate flex items-end overflow-hidden p-4 text-white ${catering ? "h-20" : "h-36"}`}>
          <Image src="/breakfast-tacos.webp" alt="Breakfast tacos with salsa verde" fill sizes="384px" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 to-transparent" />
          <p className="font-serif text-3xl italic leading-none">{catering ? "Catering" : <>Tacos all day.<br />Desde 1998.</>}</p>
        </div>
        <div hidden={catering}>
          <div className="flex justify-center gap-1 border-b border-[#293a29]/20 py-1 text-[#993b20]">
            {(Object.keys(menu) as (keyof typeof menu)[]).map(key => (
              <button key={key} type="button" className={tab} aria-pressed={category === key} onClick={() => setCategory(key)}>{key}</button>
            ))}
          </div>
          <ul className="space-y-3 p-4" aria-live="polite">
            {menu[category].map(([name, description, price]) => (
              <li key={name}>
                <div className="flex justify-between font-bold text-sm"><span>{name}</span>{price}</div>
                <p>{description}</p>
              </li>
            ))}
          </ul>
          <button type="button" className="w-full bg-[#293a29] py-3 font-bold text-white" onClick={() => setCatering(true)}>Ask about catering →</button>
        </div>
        <div hidden={!catering} className="p-4">
          {submitted ? (
            <div role="status" className="py-8 text-center">
              <strong className="text-base">Inquiry complete</strong>
              <p className="my-3">This is a demo. Nothing was sent.</p>
              <button type="button" className="underline" onClick={() => setSubmitted(false)}>Try another inquiry</button>
            </div>
          ) : (
            <form autoComplete="off" className="space-y-3 [&_input]:mt-1 [&_input]:block [&_input]:w-full [&_input]:min-w-0 [&_input]:rounded [&_input]:border [&_input]:border-[#293a29]/40 [&_input]:bg-white [&_input]:p-2 [&_input]:text-base"
              onSubmit={event => { event.preventDefault(); setSubmitted(true); }}>
              <label className="block">Email<input type="email" required placeholder="alex@example.com" /></label>
              <div className={mobile ? "space-y-3" : "grid grid-cols-[3fr_2fr] gap-2"}>
                <label className="min-w-0">Event date<input type="date" required /></label>
                <label className="min-w-0">Guests<input type="number" min="1" required placeholder="25" /></label>
              </div>
              <label className="block">Event details (optional)<input placeholder="Lunch for our team" /></label>
              <button className="w-full bg-[#293a29] py-3 font-bold text-white">Submit inquiry</button>
              <p className="text-center">Demo only. Nothing is saved or sent.</p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
