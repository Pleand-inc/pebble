import { kindOf } from "code-checks/values/kind";
import type { Kind } from "code-checks/values/kind";
import { count, fromZero, upToOne } from "code-checks/values/sets";

export const revision = kindOf(["revision"], count);

export type Revision = Kind<typeof revision>;

export const numberOfAProduct = kindOf(["number of a product"], count);

export type NumberOfAProduct = Kind<typeof numberOfAProduct>;

export const price = kindOf(["price"], fromZero);

export type Price = Kind<typeof price>;

export const share = kindOf(["share"], upToOne);

export type Share = Kind<typeof share>;

export const pixels = kindOf(["pixels"], fromZero);

export type Pixels = Kind<typeof pixels>;

export const howMany = kindOf(["how many"], count);

export type HowMany = Kind<typeof howMany>;

export const bytes = kindOf(["bytes"], count);

export type Bytes = Kind<typeof bytes>;
