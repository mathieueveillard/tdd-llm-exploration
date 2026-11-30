export type Holder = { readonly kind: "nobody" };

export type TalkingStick = { readonly holder: Holder };

export const start = (): TalkingStick => ({ holder: { kind: "nobody" } });
