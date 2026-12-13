import type { VenueSection } from "../../three/types";

export function SectionPicker({
  sections,
  selectedSectionId,
  onSelect,
}: {
  sections: VenueSection[];
  selectedSectionId?: string | null;
  onSelect(sectionId: string): void;
}) {
  return (
    <div className="flex flex-wrap gap-2" aria-label="Jump to section">
      {sections.map((section) => (
        <button
          key={section.id}
          type="button"
          aria-pressed={selectedSectionId === section.id}
          onClick={() => onSelect(section.id)}
          className={`rounded-full border px-4 py-2 text-sm ${
            selectedSectionId === section.id
              ? "border-amber-300 bg-amber-400 text-navy-950"
              : "border-white/15 text-slate-200"
          }`}
        >
          {section.name}
        </button>
      ))}
    </div>
  );
}
