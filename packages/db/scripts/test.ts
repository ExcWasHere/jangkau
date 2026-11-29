/**
 * Menjalankan uji penerimaan skema (`tests/uji-v1.1.sql`) di dalam satu
 * transaksi yang **selalu di-rollback**.
 *
 * Uji ini membuat puluhan akun, berita, dan dukungan. Menjalankannya di
 * database demo tanpa rollback akan mengotori Leaderboard dengan data uji, jadi
 * transaksi dibatalkan setelah hasil dibaca. Yang tersisa hanya output.
 *
 *   bun run db:test
 *
 * Koneksi memakai aturan yang sama dengan `scripts/apply.ts`.
 */
import { SQL } from "bun";
import { readFile } from "node:fs/promises";

const url = process.env.DATABASE_URL ?? buildUrl();
if (!url) {
  console.error(
    "DATABASE_URL belum diset.\n" +
      "Isi salah satu:\n" +
      "  DATABASE_URL=postgres://postgres.<ref>:<password>@<pooler-host>:5432/postgres\n" +
      "  SUPABASE_PROJECT_REF=<ref> SUPABASE_DB_PASSWORD=<password> [SUPABASE_DB_HOST=<pooler-host>]",
  );
  process.exit(1);
}

function buildUrl(): string | null {
  const ref = process.env.SUPABASE_PROJECT_REF;
  const password = process.env.SUPABASE_DB_PASSWORD;
  if (!ref || !password) return null;
  const host = process.env.SUPABASE_DB_HOST ?? "aws-1-ap-northeast-1.pooler.supabase.com";
  return `postgres://${encodeURIComponent(`postgres.${ref}`)}:${encodeURIComponent(password)}@${host}:5432/postgres?sslmode=require`;
}

const raw = await readFile(new URL("../tests/uji-v1.1.sql", import.meta.url), "utf8");
// `\set` adalah meta-command psql, bukan SQL.
const body = raw
  .replace(/^\\set .*$/gm, "")
  .replace(/^\s*begin\s*;\s*$/im, "")
  .replace(/^\s*commit\s*;\s*$/im, "")
  .trim();

const sql = new SQL({ url, max: 1, connection_timeout: 30 });

type ResultRow = { n: number; hasil: string; name: string; detail: string | null };
let rows: ResultRow[] = [];

try {
  await sql.begin(async (tx) => {
    await tx.unsafe(body);
    rows = (await tx.unsafe(
      "select n, case when ok then 'LULUS' else 'GAGAL' end as hasil, name, detail from t.results order by n",
    )) as ResultRow[];
    // Dilempar supaya `begin` membatalkan seluruh transaksi, bukan menyimpannya.
    throw new Error("ROLLBACK_INTENTIONAL");
  });
} catch (error) {
  if (!(error instanceof Error) || error.message !== "ROLLBACK_INTENTIONAL") {
    console.error(`GAGAL menjalankan uji\n${error instanceof Error ? error.message : error}`);
    await sql.close();
    process.exit(1);
  }
}

await sql.close();

let pass = 0;
let fail = 0;
for (const row of rows) {
  if (row.hasil === "LULUS") pass += 1;
  else fail += 1;
  const suffix = row.hasil === "GAGAL" ? `  → ${row.detail ?? ""}` : "";
  console.log(`${row.hasil.padEnd(5)} ${row.n}. ${row.name}${suffix}`);
}
console.log(`\n${pass} lulus, ${fail} gagal`);
if (fail > 0) process.exit(1);
