import StatusPage from "../page";
export const instant = false;
export default async function PublicTenantStatus({params}:{params:Promise<{slug:string}>}) { const {slug}=await params; return <StatusPage slug={slug}/>; }
