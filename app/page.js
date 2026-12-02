import Portfolio from "../components/Portfolio";
import { getServerContent } from "../lib/serverContent";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function Page() {
  const { data, offline, error } = await getServerContent();
  return (
    <Portfolio
      initialData={data}
      serverMeta={{ offline, error }}
    />
  );
}
