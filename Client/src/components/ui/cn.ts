type ClassNameValue = string | false | null | undefined;
type ClassNameResolver<State> = (state: State) => string | undefined;

export function cn(...classes: ClassNameValue[]): string;
export function cn<State>(
  ...classes: Array<ClassNameValue | ClassNameResolver<State>>
): string | ClassNameResolver<State>;
export function cn(
  ...classes: Array<ClassNameValue | ((state: any) => string | undefined)>
): string | ((state: any) => string) {
  if (classes.some((value) => typeof value === "function")) {
    return (state: any) =>
      classes
        .map((value) =>
          typeof value === "function" ? value(state) : value,
        )
        .filter(Boolean)
        .join(" ");
  }

  return classes.filter(Boolean).join(" ");
}
