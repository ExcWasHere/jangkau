import { legacyRedirect } from "./legacy-redirect";

/** Path lama: sekarang tinggal di dalam dasbor. */
export const loader = legacyRedirect("/dashboard/notifikasi");

export default function Redirectnotifikasi() {
  return null;
}
