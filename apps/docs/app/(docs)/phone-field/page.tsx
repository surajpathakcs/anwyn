import type { Metadata } from "next";
import { Blueprint, C, Code, DocHeader, DocPage, Install, PropsTable, VarsTable, h2, p } from "@/components/doc";
import { pieces } from "@/content/pieces";
import { PhoneFieldDemo } from "./demo";

const piece = pieces.find((x) => x.slug === "phone-field") ?? pieces[0];
export const metadata: Metadata = { title: piece.name, description: piece.blurb };

export default function Page() {
  return (
    <DocPage>
      <DocHeader name="Phone field">
        Type or paste a number any way you like. It&apos;s written as its country writes it, and the caret stays where
        you put it. Start with <C>+47</C> and watch the country follow.
      </DocHeader>

      <PhoneFieldDemo />

      <h2 className={h2}>What it does</h2>
      <p className={p}>
        Spaces, brackets, dashes, a <C>+</C>, a <C>00</C>: all are understood, and the number comes out in its
        country&apos;s own groups while you type. You get it back in one form for every country, <C>+447400123456</C>.
      </p>
      <p className={p}>
        A number that brings its code changes the country. The 0 people dial first at home is dropped when they leave
        the field, in the countries that drop it; in Italy, where it belongs to the number, it stays. Where several
        countries share a code, the first digits tell them apart if they can: +1 506 is Canada.
      </p>
      <p className={p}>
        Of two numbers pasted together the first is taken, and an extension is left out. A code without its plus is
        understood if that&apos;s the only way it makes a number. In Germany, whose numbers have many lengths,{" "}
        <C>4915112345678</C> makes one either way, so it stays as it was typed: put a plus before it.
      </p>
      <p className={p}>
        The two letters open a list of countries, found by name, by code, or by a whole number. They aren&apos;t flags,
        because Windows doesn&apos;t draw those.
      </p>

      <Blueprint slug="phone-field">
        However it arrives, one number is kept. Its country says how it&apos;s spaced.
      </Blueprint>

      <h2 className={h2}>Install</h2>
      <Install slug="phone-field" />

      <h2 className={h2}>Usage</h2>
      <Code>{`import { PhoneField } from "anwyn/phone-field";
import "anwyn/phone-field.css";

<PhoneField label="Your phone number" name="phone" country="GB" favourites={["GB", "IE"]} />`}</Code>
      <p className={p}>
        Without <C>country</C> it starts in the one your page&apos;s <C>lang</C> names, as <C>en-GB</C> does; else in
        the one the visitor&apos;s browser names; else in the one where the page&apos;s language is mostly spoken. To
        take numbers from a few countries only:
      </p>
      <Code>{`<PhoneField label="Mobile" country="NO" countries={["NO", "SE", "DK"]} />`}</Code>
      <p className={p}>
        A number from anywhere else is shown, but it can&apos;t be sent. That goes for countries that share a code too:
        with <C>{`countries={["US"]}`}</C>, a Canadian number is turned down.
      </p>

      <h2 className={h2}>Props</h2>
      <PropsTable
        rows={[
          { name: "label", type: "string", children: "What the field is for." },
          {
            name: "value",
            type: "string",
            optional: true,
            children: 'The whole number, "+447400123456", if you keep it.',
          },
          { name: "defaultValue", type: "string", default: '""', children: "The number to start with." },
          {
            name: "onValueChange",
            type: "(value, { country, complete }) => void",
            optional: true,
            children: "Called when the number or its country changes. country is two letters, or empty while unknown.",
          },
          { name: "country", type: "string", default: "from the page", children: "The country to start with." },
          { name: "countries", type: "readonly string[]", default: "all 245", children: "The countries it takes." },
          { name: "favourites", type: "readonly string[]", default: "[]", children: "Put at the top of the list." },
          { name: "locale", type: "string", default: "the page's lang", children: "The language of their names." },
          { name: "hint", type: "ReactNode", optional: true, children: "A few words beneath." },
          {
            name: "error",
            type: "string | null",
            optional: true,
            children: "What is wrong. It takes the hint's place, with a small nudge.",
          },
          {
            name: "labels",
            type: "Partial<PhoneFieldLabels>",
            optional: true,
            children: (
              <>
                The list&apos;s words: <C>country</C>, <C>search</C>, <C>empty</C>, <C>results(count)</C>. What it says
                when something is wrong: <C>required</C>, <C>incomplete</C>, <C>long</C>, <C>elsewhere</C>,{" "}
                <C>refused(character)</C>. And what screen readers are told: <C>changed(country)</C>.
              </>
            ),
          },
          { name: "theme", type: '"auto" | "light" | "dark"', default: '"auto"', children: "Which palette it uses." },
        ]}
      />
      <p className={p}>
        All other props go to the real <C>input</C>; <C>className</C> and <C>style</C> go to the root. The <C>name</C>{" "}
        goes to a hidden field that holds the whole number. One that isn&apos;t complete is invalid, so a form
        isn&apos;t sent with it.
      </p>

      <h2 className={h2}>Styling</h2>
      <VarsTable
        rows={[
          { name: "--anwyn-phone-colour", light: "#262421", dark: "#eae7df", children: "Words and outline." },
          { name: "--anwyn-phone-quiet", light: "#6a665e", dark: "#a19d94", children: "Label, code and hint." },
          { name: "--anwyn-phone-bed", light: "#262421 at 6.5%", dark: "#eae7df at 9%", children: "What it lies in." },
          { name: "--anwyn-phone-edge", light: "#262421 at 16%", dark: "#eae7df at 20%", children: "The hairline." },
          { name: "--anwyn-phone-paper", light: "#fbfaf6", dark: "#262421", children: "The list." },
          { name: "--anwyn-phone-error", light: "#a8452f", dark: "#e08a72", children: "Errors." },
          { name: "--anwyn-phone-radius", light: "0.875em", dark: "0.875em", children: "The corners." },
        ]}
      />

      <h2 className={h2}>Accessibility</h2>
      <p className={p}>
        The number is an ordinary field of the kind <C>tel</C>, so a phone brings up its number keys and a browser can
        fill it in. The button reads the country&apos;s name and code. It opens with a press or an arrow key; type to
        search, go through the countries with the arrows, Page Up and Page Down, choose with Enter, leave with Escape.
        Tab goes on to the number. How many were found is spoken politely, and so are a character that isn&apos;t taken
        and a country that changes as you type or paste. On a touch screen the list opens without the keyboard, which
        comes when you press the search. Numbers run from left to right on every page.
      </p>

      <h2 className={h2}>Reduced motion</h2>
      <p className={p}>The nudge becomes a short dimming. The list appears and goes at once.</p>

      <h2 className={h2}>Notes</h2>
      <p className={p}>
        It checks how long a number is and what kind it begins like, not whether it exists or who has it. Only a message
        or a call can tell you that. Codes, lengths and spacing for all 245 countries come from the data of
        Google&apos;s <C>libphonenumber</C> (Apache License 2.0) as it stood in December 2026; they are about 8 kB of
        this piece, compressed. Countries do change their numbers, so to take one it calls wrong, set <C>noValidate</C>{" "}
        on your form and decide with <C>complete</C> yourself.
      </p>
      <p className={p}>
        Argentina writes its mobiles differently at home, with a 15 in the middle. Those are only understood in the
        international way, beginning <C>+54 9</C>.
      </p>
    </DocPage>
  );
}
