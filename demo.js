// An imitation of the minibuffer. The scripts shown are Ketacs examples; what
// they do is rewritten here in JavaScript.
{
  const START = 'fun main() {\n    println("Hello")\n}';
  let text = START;
  let caret = text.indexOf("println");

  const insert = (s) => {
    text = text.slice(0, caret) + s + text.slice(caret);
    caret += s.length;
  };

  const commands = [
    {
      name: "insert-todo",
      description: "Insert a TODO marker",
      source: 'command("insert-todo", "Insert a TODO marker") {\n    insert("TODO: ")\n}',
      run: () => insert("TODO: "),
    },
    {
      name: "hello-world",
      description: "Show a greeting message",
      source: 'command("hello-world", description = "Show a greeting message") {\n    message("Hello world!")\n}',
      run: () => "Hello world!",
    },
    {
      name: "greet",
      description: "Greet someone by name",
      source: 'command("greet", description = "Greet someone by name") {\n    val name = argument ?: readString("Name: ", default = "World")\n    message("Hello, $name!")\n}',
      ask: "Name: ",
      run: (answer) => `Hello, ${answer || "World"}!`,
    },
    {
      name: "insert-heading",
      description: "Insert a comment heading",
      source: 'command("insert-heading", description = "Insert a comment heading") {\n    val heading = readString("Heading: ", allowEmpty = false)\n    insert("// --- $heading ---\\n")\n}',
      ask: "Heading: ",
      required: true,
      run: (answer) => insert(`// --- ${answer} ---\n`),
    },
  ];

  const $ = (id) => document.getElementById(id);
  const input = $("command");
  const rows = $("rows");
  let selected = 0;
  let asking = null;

  const matches = () => {
    const query = input.value.trim().toLowerCase();
    return commands.filter((c) => c.name.includes(query));
  };

  const drawEditor = () => {
    const mark = document.createElement("span");
    mark.className = "caret";
    $("editor").replaceChildren(text.slice(0, caret), mark, text.slice(caret));
  };

  const draw = () => {
    const found = asking ? [] : matches();
    selected = Math.max(0, Math.min(selected, found.length - 1));
    $("prompt").textContent = asking ? asking.ask.trim() : "M-x";
    rows.replaceChildren(...found.map((c, i) => {
      const row = document.createElement("div");
      row.className = "row";
      row.id = "row-" + i;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", String(i === selected));
      for (const value of [c.name, c.description]) {
        const cell = document.createElement("span");
        cell.textContent = value;
        row.append(cell);
      }
      // Keep the focus in the prompt when a row is clicked.
      row.addEventListener("mousedown", (e) => e.preventDefault());
      row.addEventListener("click", () => { input.focus({ preventScroll: true }); start(c); });
      return row;
    }));
    if (!asking && !found.length) {
      const empty = document.createElement("div");
      empty.className = "empty";
      empty.textContent = "No match in this demo";
      rows.append(empty);
    }
    input.setAttribute("aria-expanded", String(found.length > 0));
    if (found.length) input.setAttribute("aria-activedescendant", "row-" + selected);
    else input.removeAttribute("aria-activedescendant");

    const shown = asking || found[selected];
    if (shown) {
      $("script-name").textContent = shown.name + ".kts";
      $("script").textContent = shown.source;
    }
  };

  const finish = (command, answer) => {
    asking = null;
    input.value = "";
    $("echo").textContent = command.run(answer) || "";
    drawEditor();
    draw();
  };

  const start = (command) => {
    $("echo").textContent = "";
    if (!command.ask) return finish(command);
    asking = command;
    input.value = "";
    draw();
  };

  input.addEventListener("input", () => { selected = 0; draw(); });
  input.addEventListener("keydown", (e) => {
    if (e.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (asking) {
        const answer = input.value.trim();
        if (asking.required && !answer) $("echo").textContent = "Type a heading first";
        else finish(asking, answer);
      } else if (matches()[selected]) {
        start(matches()[selected]);
      }
    } else if (e.key === "Escape") {
      asking = null;
      input.value = "";
      $("echo").textContent = "";
      draw();
    } else if (!asking && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      const count = matches().length;
      if (count) selected = (selected + (e.key === "ArrowDown" ? 1 : count - 1)) % count;
      draw();
    }
  });

  drawEditor();
  draw();
}
