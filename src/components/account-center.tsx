"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  changePassword, login, logout, logoutAll, listSessions, requestPasswordReset,
  resetPassword, restoreSession, revokeSession, updateProfile, type AccountSession, type AccountUser,
} from "@/lib/auth-client";

type Props = { mode?: "main" | "reset" };

const fieldClass = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-600 focus:ring-2 focus:ring-sky-100";
const labelClass = "block text-sm font-medium text-slate-700";
const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50";

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function profileFrom(user: AccountUser) {
  const current = user.profile;
  const parts = (user.fullName ?? "").trim().split(/\s+/).filter(Boolean);
  return {
    firstName: current?.firstName ?? parts[0] ?? "",
    middleName: current?.middleName ?? (parts.length > 2 ? parts.slice(1, -1).join(" ") : ""),
    lastName: current?.lastName ?? (parts.length > 1 ? parts[parts.length - 1] : ""),
    phoneNumber: current?.phoneNumber ?? "",
    alternativePhone: current?.alternativePhone ?? "",
    countryCode: current?.countryCode ?? "KE",
    countryName: current?.countryCode === "KE" || !current?.countryCode ? "Kenya" : current.countryCode,
    county: current?.county ?? "",
    city: current?.city ?? "",
    physicalAddress: current?.physicalAddress ?? "",
    postalAddress: current?.postalAddress ?? "",
    occupation: current?.occupation ?? "",
    preferredContactMethod: current?.preferredContactMethod === "phone" ? "phone" as const : "email" as const,
  };
}

function Notice({ children, tone = "error" }: { children: React.ReactNode; tone?: "error" | "success" | "info" }) {
  const styles = tone === "error" ? "border-rose-200 bg-rose-50 text-rose-800" : tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-sky-200 bg-sky-50 text-sky-900";
  return <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl border p-3 text-sm leading-6 ${styles}`}>{children}</p>;
}

function PasswordResetRequest({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { setNotice(await requestPasswordReset(email)); }
    catch (cause) { setError(messageOf(cause, "Unable to request a reset.")); }
    finally { setBusy(false); }
  }
  return <section className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Account recovery</p>
    <h1 className="mt-3 text-3xl font-semibold tracking-tight">Reset your password</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600">Enter the email address on your AssetPass identity. If an account exists, we’ll send a secure, time-limited reset link.</p>
    <form onSubmit={submit} className="mt-7 space-y-5">
      <label className={labelClass}>Email address<input className={fieldClass} type="email" required maxLength={320} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} /></label>
      {error && <Notice>{error}</Notice>}{notice && <Notice tone="success">{notice}</Notice>}
      <button className={buttonClass} disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
      <button type="button" onClick={onBack} className="ml-3 text-sm font-semibold text-slate-600 hover:text-slate-900">Back to sign in</button>
    </form>
  </section>;
}

function LoginPanel({ onRecover }: { onRecover: () => void }) {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
  const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try { await login(email,password); window.location.reload(); }
    catch(cause) { setError(messageOf(cause,"Unable to sign in.")); }
    finally { setBusy(false); }
  }
  return <section className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Your central AssetPass identity</p>
    <h1 className="mt-3 text-3xl font-semibold tracking-tight">Sign in to your account</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600">Use the same AssetPass credentials you use for the App and Marketplace.</p>
    <form onSubmit={submit} className="mt-7 space-y-5">
      <label className={labelClass}>Email address<input className={fieldClass} type="email" required maxLength={320} autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} /></label>
      <label className={labelClass}>Password<input className={fieldClass} type="password" required maxLength={1024} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} /></label>
      {error && <Notice>{error}</Notice>}
      <button className={buttonClass+" w-full"} disabled={busy}>{busy ? "Signing in…" : "Sign in securely"}</button>
      <button type="button" onClick={onRecover} className="text-sm font-semibold text-sky-700 hover:text-sky-900">Forgot password?</button>
    </form>
  </section>;
}

function ProfileEditor({ user, onSaved }: { user: AccountUser; onSaved: (user: AccountUser) => void }) {
  const [profile,setProfile]=useState(()=>profileFrom(user));
  const [error,setError]=useState(""); const [success,setSuccess]=useState(""); const [busy,setBusy]=useState(false);
  function set<K extends keyof typeof profile>(key: K, value: typeof profile[K]) { setProfile(current=>({...current,[key]:value})); setSuccess(""); }
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setSuccess("");
    try {
      const updated = await updateProfile({
        ...profile, countryName: profile.countryName.trim() || profile.countryCode, middleName: profile.middleName.trim() || null,
        alternativePhone: profile.alternativePhone.trim() || null,
        county: profile.county.trim() || null, city: profile.city.trim() || null,
        physicalAddress: profile.physicalAddress.trim() || null,
        postalAddress: profile.postalAddress.trim() || null, occupation: profile.occupation.trim() || null,
      });
      onSaved(updated); setSuccess("Your central profile has been updated.");
    } catch(cause) { setError(messageOf(cause,"Unable to update your profile.")); }
    finally { setBusy(false); }
  }
  return <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <div><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Central identity</p><h2 className="mt-2 text-2xl font-semibold">Personal profile</h2><p className="mt-2 text-sm leading-6 text-slate-600">These details belong to your central AssetPass identity and are reused by connected products.</p></div>
    <form onSubmit={submit} className="mt-7 space-y-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>First name *<input className={fieldClass} required maxLength={100} autoComplete="given-name" value={profile.firstName} onChange={e=>set("firstName",e.target.value)} /></label>
        <label className={labelClass}>Middle name<input className={fieldClass} maxLength={100} autoComplete="additional-name" value={profile.middleName} onChange={e=>set("middleName",e.target.value)} /></label>
        <label className={labelClass}>Last name *<input className={fieldClass} required maxLength={100} autoComplete="family-name" value={profile.lastName} onChange={e=>set("lastName",e.target.value)} /></label>
        <label className={labelClass}>Occupation<input className={fieldClass} maxLength={160} value={profile.occupation} onChange={e=>set("occupation",e.target.value)} /></label>
      </div>
      <div className="border-t border-slate-100 pt-6"><h3 className="font-semibold">Contact information</h3><div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>Primary phone *<input className={fieldClass} required type="tel" maxLength={40} autoComplete="tel" placeholder="+254712345678" value={profile.phoneNumber} onChange={e=>set("phoneNumber",e.target.value)} /></label>
        <label className={labelClass}>Alternative phone<input className={fieldClass} type="tel" maxLength={40} value={profile.alternativePhone} onChange={e=>set("alternativePhone",e.target.value)} /></label>
        <label className={labelClass}>Preferred contact method<select className={fieldClass} value={profile.preferredContactMethod} onChange={e=>set("preferredContactMethod",e.target.value as "email"|"phone")}><option value="email">Email</option><option value="phone">Phone</option></select></label>
        <label className={labelClass}>Country name<input className={fieldClass} required maxLength={160} value={profile.countryName} onChange={e=>set("countryName",e.target.value)} /></label><label className={labelClass}>Country code<input className={fieldClass} required minLength={2} maxLength={2} pattern="[A-Za-z]{2}" value={profile.countryCode} onChange={e=>set("countryCode",e.target.value.toUpperCase())} /><span className="mt-1 block text-xs text-slate-500">Two-letter ISO code, for example KE.</span></label>
        <label className={labelClass}>County / region<input className={fieldClass} maxLength={160} value={profile.county} onChange={e=>set("county",e.target.value)} /></label>
        <label className={labelClass}>City / town<input className={fieldClass} maxLength={160} value={profile.city} onChange={e=>set("city",e.target.value)} /></label>
        <label className={labelClass+" sm:col-span-2"}>Physical address<textarea className={fieldClass} rows={2} maxLength={2000} value={profile.physicalAddress} onChange={e=>set("physicalAddress",e.target.value)} /></label>
        <label className={labelClass+" sm:col-span-2"}>Postal address<input className={fieldClass} maxLength={200} value={profile.postalAddress} onChange={e=>set("postalAddress",e.target.value)} /></label>
      </div></div>
      {error&&<Notice>{error}</Notice>}{success&&<Notice tone="success">{success}</Notice>}
      <button className={buttonClass} disabled={busy}>{busy?"Saving…":"Save profile"}</button>
    </form>
  </section>;
}

function SecurityPanel({ onSignedOut }: { onSignedOut: () => void }) {
  const [current,setCurrent]=useState(""); const [next,setNext]=useState(""); const [confirm,setConfirm]=useState("");
  const [error,setError]=useState(""); const [notice,setNotice]=useState(""); const [busy,setBusy]=useState(false);
  const [allBusy,setAllBusy]=useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    if(next!==confirm){setError("The new passwords do not match.");return;}
    if(next.length<12){setError("Use a password containing at least 12 characters.");return;}
    setBusy(true);
    try { await changePassword(current,next); setNotice("Password changed. All existing sessions were revoked; sign in again with your new password."); setTimeout(onSignedOut,900); }
    catch(cause){setError(messageOf(cause,"Unable to change your password."));}
    finally{setBusy(false);}
  }
  async function signOutEverywhere() {
    if(!window.confirm("Sign out this AssetPass identity from every active session?")) return;
    setAllBusy(true);setError("");
    try{await logoutAll();onSignedOut();}
    catch(cause){setError(messageOf(cause,"Unable to revoke all sessions."));}
    finally{setAllBusy(false);}
  }
  return <section className="space-y-5">
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Account security</p><h2 className="mt-2 text-2xl font-semibold">Change password</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Changing your password revokes all active sessions, including this one. You will need to sign in again.</p>
      <form onSubmit={submit} className="mt-6 max-w-xl space-y-4">
        <label className={labelClass}>Current password<input className={fieldClass} type="password" required maxLength={1024} autoComplete="current-password" value={current} onChange={e=>setCurrent(e.target.value)} /></label>
        <label className={labelClass}>New password<input className={fieldClass} type="password" required minLength={12} maxLength={1024} autoComplete="new-password" value={next} onChange={e=>setNext(e.target.value)} /></label>
        <label className={labelClass}>Confirm new password<input className={fieldClass} type="password" required minLength={12} maxLength={1024} autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} /></label>
        {error&&<Notice>{error}</Notice>}{notice&&<Notice tone="success">{notice}</Notice>}
        <button className={buttonClass} disabled={busy}>{busy?"Updating…":"Change password"}</button>
      </form>
    </div>
    <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 sm:p-8">
      <h3 className="font-semibold text-amber-950">Sign out everywhere</h3><p className="mt-2 max-w-2xl text-sm leading-6 text-amber-900">Revoke all active AssetPass sessions across the App, Marketplace and Account Center. You will be signed out here too.</p>
      <button className="mt-5 inline-flex min-h-11 items-center rounded-xl border border-amber-300 bg-white px-5 py-2.5 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50" onClick={signOutEverywhere} disabled={allBusy}>{allBusy?"Revoking sessions…":"Sign out all sessions"}</button>
    </div>
  </section>;
}


function SessionsPanel({ onSignedOut }: { onSignedOut: () => void }) {
  const [sessions,setSessions]=useState<AccountSession[]>([]);
  const [loading,setLoading]=useState(true);
  const [busyId,setBusyId]=useState("");
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    let active=true;
    listSessions().then(items=>{if(active)setSessions(items);})
      .catch(cause=>{if(active)setError(messageOf(cause,"Unable to load active sessions."));})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[]);
  async function revoke(item: AccountSession) {
    const prompt = item.isCurrent
      ? "Sign out this current Account Center session?"
      : "Revoke this session? It will no longer be able to refresh its credentials.";
    if(!window.confirm(prompt)) return;
    setBusyId(item.id);setError("");setNotice("");
    try {
      await revokeSession(item.id,item.isCurrent);
      if(item.isCurrent){onSignedOut();return;}
      setSessions(current=>current.filter(session=>session.id!==item.id));
      setNotice("The selected session and its refresh-token family were revoked.");
    } catch(cause) { setError(messageOf(cause,"Unable to revoke this session.")); }
    finally { setBusyId(""); }
  }
  return <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Account security</p>
    <h2 className="mt-2 text-2xl font-semibold">Active sessions</h2>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Review active AssetPass sign-in sessions. Revoking a session invalidates its complete refresh-token family. The current session is identified using the backend session claim.</p>
    {error&&<div className="mt-5"><Notice>{error}</Notice></div>}
    {notice&&<div className="mt-5"><Notice tone="success">{notice}</Notice></div>}
    {loading?<p className="mt-6 text-sm text-slate-500">Loading active sessions…</p>:sessions.length===0?<p className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">No active sessions were returned by the identity service.</p>:<ul className="mt-6 divide-y divide-slate-100">{sessions.map(session=><li key={session.id} className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><p className="font-semibold">{session.userAgent||"Unidentified browser or device"}</p>{session.isCurrent&&<span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">This session</span>}</div><p className="mt-1 text-xs leading-5 text-slate-500">Started {new Date(session.createdAt).toLocaleString()} · Last used {session.lastUsedAt?new Date(session.lastUsedAt).toLocaleString():"Not recorded"}</p><p className="mt-1 text-xs text-slate-500">IP address: {session.sourceIp||"Not recorded"} · Expires {new Date(session.expiresAt).toLocaleString()}</p></div><button onClick={()=>revoke(session)} disabled={busyId===session.id} className="min-h-10 shrink-0 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800 disabled:opacity-50">{busyId===session.id?"Revoking…":session.isCurrent?"Sign out this session":"Revoke session"}</button></li>)}</ul>}
    <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">Session metadata is provided by the backend. Browser and IP details may be approximate when network proxies are involved.</p>
  </section>;
}

function Dashboard({ user, onUser, onSignOut }: { user: AccountUser; onUser: (user: AccountUser)=>void; onSignOut:()=>void }) {
  const [tab,setTab]=useState<"overview"|"profile"|"security"|"sessions">("overview");
  const [signingOut,setSigningOut]=useState(false);
  const organizations=useMemo(()=>user.organizations??[],[user.organizations]);
  async function signOut() { setSigningOut(true); try { await logout(); onSignOut(); } finally { setSigningOut(false); } }
  const tabs=[["overview","Overview"],["profile","Personal profile"],["security","Security"],["sessions","Sessions"]] as const;
  return <main className="min-h-screen">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8"><Link href="/" className="flex items-center gap-3 font-bold tracking-tight"><span className="grid size-9 place-items-center rounded-xl bg-sky-800 text-lg text-white">A</span><span>AssetPass <span className="font-medium text-slate-500">Account Center</span></span></Link><button onClick={signOut} disabled={signingOut} className="text-sm font-semibold text-slate-600 hover:text-slate-950">{signingOut?"Signing out…":"Sign out"}</button></div></header>
    <div className="mx-auto max-w-6xl px-5 py-9 sm:px-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Central identity</p><h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Welcome, {user.fullName.split(" ")[0]||"back"}</h1><p className="mt-2 text-sm text-slate-600">{user.email}</p></div><div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm"><span className="text-slate-500">Account status</span><p className="mt-1 font-semibold capitalize">{user.status.toLowerCase()}</p></div></div>
      <nav className="mt-8 flex gap-2 overflow-x-auto border-b border-slate-200" aria-label="Account sections">{tabs.map(([key,label])=><button key={key} onClick={()=>setTab(key)} className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold ${tab===key?"border-sky-700 text-sky-800":"border-transparent text-slate-500 hover:text-slate-900"}`}>{label}</button>)}</nav>
      <div className="mt-7">{tab==="profile"?<ProfileEditor user={user} onSaved={onUser}/>:tab==="security"?<SecurityPanel onSignedOut={onSignOut}/>:tab==="sessions"?<SessionsPanel onSignedOut={onSignOut}/>:<div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Identity overview</p><h2 className="mt-2 text-xl font-semibold">Your connected AssetPass relationships</h2><div className="mt-5 divide-y divide-slate-100">
          <div className="flex items-center justify-between py-4"><div><p className="font-semibold">AssetPass App</p><p className="mt-1 text-xs text-slate-500">Individual, Organisation and Platform workspaces</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${user.applicationEntitlements?.assetpassApp?.active?"bg-emerald-50 text-emerald-800":"bg-slate-100 text-slate-600"}`}>{user.applicationEntitlements?.assetpassApp?.active?"Enabled":"Not enabled"}</span></div>
          <div className="flex items-center justify-between py-4"><div><p className="font-semibold">Marketplace</p><p className="mt-1 text-xs text-slate-500">Marketplace participation entitlement</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${user.applicationEntitlements?.marketplace?.active?"bg-emerald-50 text-emerald-800":"bg-slate-100 text-slate-600"}`}>{user.applicationEntitlements?.marketplace?.active?"Enabled":"Not enabled"}</span></div>
        </div><div className="mt-5 flex flex-wrap gap-3"><a className="text-sm font-semibold text-sky-700 hover:text-sky-900" href="https://app.assetpass.nexushubgroup.co.ke/">Open AssetPass App ↗</a><a className="text-sm font-semibold text-sky-700 hover:text-sky-900" href="https://marketplace.assetpass.nexushubgroup.co.ke/">Open Marketplace ↗</a></div></section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Organisation memberships</p><h2 className="mt-2 text-xl font-semibold">Your organisations</h2>{organizations.length? <ul className="mt-5 divide-y divide-slate-100">{organizations.map(org=><li key={org.id} className="py-4"><p className="font-semibold">{org.displayName}</p><p className="mt-1 text-xs text-slate-500">{org.category} · Membership {org.membership.status.toLowerCase()}</p><p className="mt-1 text-xs text-slate-500">{org.roles.map(role=>role.name).join(", ")||"No active role details"}</p></li>)}</ul>:<p className="mt-4 text-sm leading-6 text-slate-600">No organisation memberships are currently returned by your central identity record.</p>}<p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">Membership details are displayed from the identity service. Organisation administration and invitation actions remain in the AssetPass App.</p></section>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:col-span-2 sm:p-8"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Privacy and account data</p><h2 className="mt-2 text-xl font-semibold">Central account controls</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">Your identity and profile are managed here. Product-specific consent, organisation governance and Marketplace participation decisions remain with their authoritative product workflows. A central consent editing API is not currently exposed, so this page does not imply that consent settings can be changed here.</p><button onClick={()=>setTab("profile")} className="mt-4 text-sm font-semibold text-sky-700 hover:text-sky-900">Review personal profile →</button></section>
      </div>}</div>
    </div>
    <footer className="border-t border-slate-200 px-5 py-6 text-center text-xs text-slate-500">AssetPass · One identity, separate product experiences</footer>
  </main>;
}

export default function AccountCenter({ mode = "main" }: Props) {
  const [user,setUser]=useState<AccountUser|null>(null);
  const [status,setStatus]=useState<"loading"|"ready"|"error">("loading");
  const [recover,setRecover]=useState(false);
  const [resetToken]=useState(()=>mode==="reset" && typeof window!=="undefined" ? window.location.hash.slice(1) : "");
  const [resetPasswordValue,setResetPasswordValue]=useState("");
  const [confirmValue,setConfirmValue]=useState("");
  const [resetError,setResetError]=useState("");
  const [resetSuccess,setResetSuccess]=useState(false);
  const [resetBusy,setResetBusy]=useState(false);
  useEffect(()=>{
    if(mode==="reset") return;
    let active=true;
    restoreSession().then(value=>{if(active){setUser(value);setStatus("ready");}}).catch(()=>{if(active)setStatus("error");});
    return ()=>{active=false;};
  },[mode]);
  if(mode==="main" && status==="loading") return <main className="grid min-h-screen place-items-center text-sm text-slate-600">Loading your secure account…</main>;
  if(mode==="reset") {
    async function submit(event:FormEvent){event.preventDefault();setResetError("");if(!resetToken){setResetError("The reset link is missing its token. Request a new link.");return;}if(resetPasswordValue!==confirmValue){setResetError("The new passwords do not match.");return;}if(resetPasswordValue.length<12){setResetError("Use a password containing at least 12 characters.");return;}setResetBusy(true);try{await resetPassword(resetToken,resetPasswordValue);setResetSuccess(true);window.history.replaceState(null,"",window.location.pathname);}catch(cause){setResetError(messageOf(cause,"Unable to reset your password."));}finally{setResetBusy(false);}}
    return <main className="grid min-h-screen place-items-center px-5 py-12"><section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"><p className="text-xs font-bold uppercase tracking-[.18em] text-sky-700">Account recovery</p><h1 className="mt-3 text-3xl font-semibold">Choose a new password</h1>{resetSuccess?<div className="mt-6 space-y-4"><Notice tone="success">Your password has been reset. Sign in using your new password.</Notice><Link className={buttonClass} href="/">Continue to sign in</Link></div>:<form onSubmit={submit} className="mt-6 space-y-4"><p className="text-sm leading-6 text-slate-600">Reset links expire after 15 minutes and can be used once.</p><label className={labelClass}>New password<input className={fieldClass} type="password" minLength={12} maxLength={1024} required value={resetPasswordValue} onChange={e=>setResetPasswordValue(e.target.value)} /></label><label className={labelClass}>Confirm new password<input className={fieldClass} type="password" minLength={12} maxLength={1024} required value={confirmValue} onChange={e=>setConfirmValue(e.target.value)} /></label>{resetError&&<Notice>{resetError}</Notice>}<button className={buttonClass} disabled={resetBusy}>{resetBusy?"Resetting…":"Reset password"}</button></form>}</section></main>;
  }
  if(status==="error") return <main className="grid min-h-screen place-items-center px-5"><section className="max-w-md rounded-2xl border border-rose-200 bg-white p-6"><Notice>We could not restore your session. Check your connection and retry.</Notice><button className={buttonClass+" mt-4"} onClick={()=>window.location.reload()}>Retry</button></section></main>;
  if(user) return <Dashboard user={user} onUser={setUser} onSignOut={()=>{setUser(null);setStatus("ready");}} />;
  return <main className="flex min-h-screen flex-col bg-slate-50"><header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8"><Link href="/" className="flex items-center gap-3 font-bold"><span className="grid size-9 place-items-center rounded-xl bg-sky-800 text-lg text-white">A</span>AssetPass <span className="font-medium text-slate-500">Account Center</span></Link><span className="text-xs text-slate-500">Secure central account access</span></header><div className="flex flex-1 items-center justify-center px-5 py-10">{recover?<PasswordResetRequest onBack={()=>setRecover(false)}/>:<LoginPanel onRecover={()=>setRecover(true)}/>}</div><footer className="py-6 text-center text-xs text-slate-500">Use your existing AssetPass identity · App and Marketplace remain separate products</footer></main>;
}
