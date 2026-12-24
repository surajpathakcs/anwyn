/** Writes down what a form is told: the field's name, and what the form holds for it at that moment. */
export function hear(type: "input" | "change" = "change"): string[] {
  const form = document.querySelector("form");
  if (!form) throw new Error("There is no form to listen to.");
  const heard: string[] = [];
  form.addEventListener(type, (event) => {
    const { name } = event.target as HTMLInputElement;
    // What is being typed into a field that has no name isn't a value yet.
    if (name) heard.push(`${name}=${new FormData(form).getAll(name).map(String).join()}`);
  });
  return heard;
}
