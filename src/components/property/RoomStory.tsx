import { useLocale, useTranslations } from "next-intl";
import type { LocaleCode, Property } from "@/data/types";
import { cn } from "@/lib/cn";
import { SeeInThreeD } from "./SeeInThreeD";

/**
 * Room by room, floor by floor. Each room can be opened in the 3D model when
 * the model has it (`modelRoomIds`). Real room photos can join these cards later.
 */
export function RoomStory({ property, modelRoomIds }: { property: Property; modelRoomIds: Set<string> }) {
  const locale = useLocale() as LocaleCode;
  const t = useTranslations("property");
  const floors = property.floorPlans
    .map((plan) => ({ plan, rooms: property.rooms.filter((r) => r.floorId === plan.floorId) }))
    .filter((f) => f.rooms.length > 0);
  // Rooms on floors without a plan entry still appear, after the others.
  const listed = new Set(floors.flatMap((f) => f.rooms.map((r) => r.id)));
  const rest = property.rooms.filter((r) => !listed.has(r.id));
  // Rooms are numbered in reading order: floor by floor, then the rest.
  const number = new Map([...floors.flatMap((f) => f.rooms), ...rest].map((r, i) => [r.id, i + 1]));

  // With an odd number of rooms the first card spans both columns, so the grid has no hole.
  const card = (room: Property["rooms"][number], i: number, all: Property["rooms"]) => {
    const wide = i === 0 && all.length % 2 === 1;
    const name = room.name[locale];
    return (
      <li key={room.id} className={cn("flex flex-col rounded-card border border-line bg-paper p-4 sm:min-h-40 sm:p-5", wide && "sm:col-span-2")}>
        <span className="text-sm tabular-nums text-muted">{String(number.get(room.id)).padStart(2, "0")}</span>
        <p className={cn("mt-2 font-display text-3xl leading-tight text-forest md:text-4xl", wide && "md:text-6xl")}>{name}</p>
        {room.note ? <p className="mt-2 text-sm text-muted">{room.note[locale]}</p> : null}
        {modelRoomIds.has(room.id) ? (
          <div className="mt-auto pt-1 sm:pt-4">
            <SeeInThreeD roomId={room.id} roomName={name} label={t("story.seeIn3d")} />
          </div>
        ) : null}
      </li>
    );
  };

  if (property.rooms.length === 0) return <p className="text-muted">{t("noRooms")}</p>;

  return (
    <div className="flex flex-col gap-10">
      {floors.map(({ plan, rooms }) => (
        <div key={plan.floorId}>
          <h3 className="mb-4 flex items-baseline justify-between gap-4 border-b border-line pb-2">
            <span className="font-display text-2xl font-normal italic text-forest md:text-3xl">{plan.label[locale]}</span>
            <span className="font-sans text-sm font-normal text-muted">{t("story.roomCount", { count: rooms.length })}</span>
          </h3>
          <ul className="grid gap-4 sm:grid-cols-2">{rooms.map(card)}</ul>
        </div>
      ))}
      {rest.length > 0 ? <ul className="grid gap-4 sm:grid-cols-2">{rest.map(card)}</ul> : null}
    </div>
  );
}
