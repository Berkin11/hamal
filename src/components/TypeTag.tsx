import { LISTING_TYPE_LABEL } from "@/lib/constants";

export function TypeTag({ type }: { type: "JOB" | "SERVICE" }) {
  return <span className={`tag ${type === "JOB" ? "tag-job" : "tag-svc"}`}>{LISTING_TYPE_LABEL[type]}</span>;
}
