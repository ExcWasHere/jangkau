import { legacyRedirect } from "./legacy-redirect";

/** Path lama: sekarang tinggal di dalam dasbor. */
export const loader = legacyRedirect("/dashboard/admin");

export default function Redirectadmin() {
  return null;
}
