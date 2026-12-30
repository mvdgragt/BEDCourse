const list = document.querySelector("#books");
const form = document.querySelector("#add-book");
const message = document.querySelector("#message");

async function showBooks() {
  const res = await fetch("/books?sort=title&limit=100");
  const body = await res.json();
  if (!res.ok) {
    message.textContent = body.error;
    return;
  }
  list.replaceChildren(
    ...body.data.map((book) => {
      const li = document.createElement("li");
      const details = [book.author?.name, book.genre, book.publishedYear];
      li.textContent = [book.title, ...details].filter(Boolean).join(", ");
      return li;
    }),
  );
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  // Leave out empty fields, so optional ones stay optional.
  const fields = [...new FormData(form)].filter(([, value]) => value !== "");
  const res = await fetch("/books", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(fields)),
  });
  const body = await res.json();
  message.textContent = res.ok ? `Added ${body.title}` : body.error;
  if (res.ok) {
    form.reset();
    showBooks();
  }
});

showBooks();
