export function generateOrderNumber(date = new Date()) {
  const datePart = [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("");
  const randomPart = String(Math.floor(1000 + Math.random() * 9000));

  return `FB-${datePart}-${randomPart}`;
}
