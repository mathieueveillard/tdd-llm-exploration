export type PersonId = string & { readonly __brand: "PersonId" };

type Tag = "kind";

type Tagged<T extends string> = { readonly [K in Tag]: T };

export type Person = Tagged<"person"> & { readonly id: PersonId };

export type Nobody = Tagged<"nobody">;

export type Holder = Person | Nobody;

export type TalkingStick = Holder;

export const start = (): TalkingStick => ({ kind: "nobody" });

export const take = (person: Person) => (_stick: TalkingStick): TalkingStick => person;
