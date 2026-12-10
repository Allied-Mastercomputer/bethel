import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@allied/ui/dropdown-menu";

/** A labelled set of menu choices of which one is picked. */
export function ChoiceGroup<Choice extends string>({
  label,
  choices,
  value,
  labelOf,
  onChange,
}: {
  readonly label: string;
  readonly choices: readonly Choice[];
  readonly value: Choice;
  readonly labelOf: (choice: Choice) => string;
  readonly onChange: (choice: Choice) => void;
}) {
  return (
    <>
      <DropdownMenuLabel>{label}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={value}
        onValueChange={(picked) => {
          const choice = choices.find((candidate) => candidate === picked);
          if (choice !== undefined) {
            onChange(choice);
          }
        }}
      >
        {choices.map((choice) => (
          <DropdownMenuRadioItem key={choice} value={choice}>
            {labelOf(choice)}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  );
}
