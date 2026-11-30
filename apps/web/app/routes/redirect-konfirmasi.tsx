import { legacyRedirect } from "./legacy-redirect";

/** Path lama: sekarang tinggal di dalam dasbor. */
export const loader = legacyRedirect("/dashboard/konfirmasi");

export default function Redirectkonfirmasi() {
  return null;
}
