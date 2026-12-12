import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { InvitationRow } from "@/components/team/invitation-row";
import { InviteForm } from "@/components/team/invite-form";
import { MemberRow } from "@/components/team/member-row";
import { Card } from "@/components/ui/card";
import { getCurrentUser, getInvitations, getMembers, getWorkspace } from "@/lib/session";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const { current } = await getWorkspace();
  if (!current) redirect("/onboarding");

  const canManage = current.permissions.includes("members:manage");
  const [members, invitations] = await Promise.all([
    getMembers(current.slug),
    canManage ? getInvitations(current.slug) : [],
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-semibold">Your team</h1>
        <p className="mt-2 text-muted">The people who hire with you at {current.name}.</p>
      </div>

      {canManage && (
        <Card>
          <h2 className="mb-4 font-display text-xl font-semibold">Invite someone</h2>
          {user.emailVerified ? (
            <InviteForm key={current.slug} slug={current.slug} />
          ) : (
            <p className="rounded-2xl bg-honey px-4 py-3 text-sm font-medium">
              Confirm your own email first. You can send the link again from the Today page.
            </p>
          )}
        </Card>
      )}

      <Card>
        <h2 className="font-display text-xl font-semibold">Members ({members.length})</h2>
        <ul className="divide-y divide-lilac">
          {members.map((member) => (
            <MemberRow
              key={`${current.slug}-${member.userId}`}
              slug={current.slug}
              member={member}
              isYou={member.userId === user.id}
              canManage={canManage}
              canManageOwners={current.permissions.includes("owners:manage")}
            />
          ))}
        </ul>
      </Card>

      {invitations.length > 0 && (
        <Card>
          <h2 className="font-display text-xl font-semibold">Waiting to join</h2>
          <ul className="divide-y divide-lilac">
            {invitations.map((invitation) => (
              <InvitationRow key={invitation.id} slug={current.slug} invitation={invitation} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
