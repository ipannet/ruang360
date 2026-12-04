/**
 * Lets parts of the page outside the viewer (the room-by-room list) ask the
 * viewer to show a room. Detail: the room id from the model spec.
 */
export const SELECT_ROOM_EVENT = "ruang360:select-room";

export function requestRoom(roomId: string) {
  window.dispatchEvent(new CustomEvent<string>(SELECT_ROOM_EVENT, { detail: roomId }));
}
