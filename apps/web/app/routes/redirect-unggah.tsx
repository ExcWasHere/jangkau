import { legacyRedirect } from "./legacy-redirect";

/** Path lama: sekarang tinggal di dalam dasbor. */
export const loader = legacyRedirect("/dashboard/unggah");

export default function Redirectunggah() {
  return null;
}
