// Joins the truthy names with a space: classNames("a", false, "b") -> "a b".
export function classNames(...names) {
  return names.filter(Boolean).join(" ");
}
