import { legacyRedirect } from "./legacy-redirect";

/** Path lama: sekarang tinggal di dalam dasbor. */
export const loader = legacyRedirect("/dashboard/profil");

export default function Redirectsaya() {
  return null;
}
