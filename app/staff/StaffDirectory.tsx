"use client";
import { CopyModal, ModalPresence } from "../components/ui/Modal";
import { useMemo, useState } from "react";
import { Check, Copy, Search, Crown, X } from "lucide-react";
import { copyText } from "../utils/clipboard";
import type { StaffMember, StaffRoleKey } from "../lib/types";

const OWNER_NAMES = ["sscefalixx", "gafgafovh"] as const;
const DEFAULT_OWNER_POSITION = "Разработчик · Дизайнер · CEO";
const ROLE_LABELS: Record<StaffRoleKey, string> = {
  administration: "Администрация",
  moderators: "Модераторы",
  developers: "Разработчики",
  helpers: "Помощники",
};
const ROLE_ORDER: StaffRoleKey[] = [
  "administration",
  "moderators",
  "developers",
  "helpers",
];

type Owner = {
  name: string;
  position: string;
  description: string;
  image: string;
};

function normalizeName(name: string): string {
  return name.trim().normalize("NFKC").toLowerCase();
}

function CopyNick({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, showManual] = useState(false);
  return (
    <>
      <button
        type="button"
        className="staffCopy"
        aria-label={`Скопировать ник ${value}`}
        onClick={async () => {
          const ok = await copyText(value);
          if (!ok) {
            showManual(true);
            return;
          }
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? <Check size={15} /> : <Copy size={15} />}
      </button>
      <ModalPresence>
        {manual && (
          <CopyModal
            label="Ник игрока"
            value={value}
            onClose={() => showManual(false)}
          />
        )}
      </ModalPresence>
    </>
  );
}

function MemberCard({
  name,
  position,
  description,
  role,
  owner,
  image,
}: {
  name: string;
  position: string;
  description: string;
  role?: StaffRoleKey;
  owner?: boolean;
  image?: string;
}) {
  const positions = position
    .split("·")
    .map((item) => item.trim())
    .filter((item) => item && !(owner && item === "Владелец"));
  return (
    <article className={`staffCard${owner ? " staffOwner" : ""}`}>
      {owner && image && (
        <div
          className="staffOwnerArt"
          style={{ backgroundImage: `url(${image})` }}
          aria-hidden="true"
        />
      )}
      <div className="staffCardBody">
        <div className="staffIdentity">
          <img
            src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/96`}
            alt=""
            width={44}
            height={44}
            loading="lazy"
          />
          <div>
            <h3>{name}</h3>
            <small>
              {owner ? (
                <>
                  <Crown size={15} /> Владелец проекта
                </>
              ) : (
                ROLE_LABELS[role ?? "helpers"]
              )}
            </small>
          </div>
          <CopyNick value={name} />
        </div>
        {positions.length > 0 && (
          <div className="staffPositions">
            {positions.map((item) => (
              <span key={item}>{item}</span>
            ))}
          </div>
        )}
        {description && <p>{description}</p>}
      </div>
    </article>
  );
}

export function StaffDirectory({
  members,
  failed,
}: {
  members: StaffMember[] | null;
  failed: boolean;
}) {
  const [query, setQuery] = useState("");
  const list = useMemo(() => members ?? [], [members]);
  const byName = useMemo(() => {
    const map = new Map<string, StaffMember>();
    for (const member of list) {
      const key = normalizeName(member.name);
      if (!map.has(key)) map.set(key, member);
    }
    return map;
  }, [list]);

  const owners: Owner[] = OWNER_NAMES.map((name) => {
    const record = byName.get(normalizeName(name));
    const position = record?.position.trim();
    return {
      name,
      position:
        position && position !== "Владелец" ? position : DEFAULT_OWNER_POSITION,
      description: record?.description ?? "",
      image: `/images/artwork/owner-${name}.${name === "sscefalixx" ? "jpg" : "webp"}`,
    };
  });

  const team = useMemo(() => {
    const ownerKeys = new Set(OWNER_NAMES.map(normalizeName));
    const seen = new Set<string>();
    const result: StaffMember[] = [];
    for (const member of list) {
      const key = normalizeName(member.name);
      if (
        ownerKeys.has(key) ||
        seen.has(key) ||
        (key === "sscefalix" && member.position === "Владелец")
      ) {
        continue;
      }
      seen.add(key);
      result.push(member);
    }
    return result;
  }, [list]);

  const needle = query.trim().toLowerCase();
  const visibleOwners = owners.filter((owner) =>
    normalizeName([owner.name, owner.position, "Владелец"].join(" ")).includes(
      needle,
    ),
  );
  const groups = ROLE_ORDER.map((role) => ({
    role,
    label: ROLE_LABELS[role],
    members: team.filter(
      (member) =>
        member.role === role &&
        normalizeName(
          [member.name, member.position, ROLE_LABELS[role]].join(" "),
        ).includes(needle),
    ),
  })).filter((group) => group.members.length > 0);

  const hasAny = visibleOwners.length > 0 || groups.length > 0;
  const searchVisible = team.length > 0 || query.length > 0;

  return (
    <div className="staffDirectory">
      {searchVisible && (
        <label className="staffSearch">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            placeholder="Поиск по нику или роли"
            aria-label="Поиск по составу"
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              aria-label="Очистить поиск"
              onClick={() => setQuery("")}
            >
              <X size={16} />
            </button>
          )}
        </label>
      )}

      {failed && (
        <p role="status">
          Не удалось загрузить остальных участников. Попробуй обновить страницу
          позже.
        </p>
      )}

      {visibleOwners.length > 0 && (
        <section aria-label="Владельцы проекта">
          <h2>Владельцы проекта</h2>
          <div className="staffGrid staffOwnerGrid">
            {visibleOwners.map((owner) => (
              <MemberCard
                key={owner.name}
                owner
                name={owner.name}
                position={owner.position}
                description={owner.description}
                image={owner.image}
              />
            ))}
          </div>
        </section>
      )}

      {groups.map((group) => (
        <section key={group.role} aria-label={group.label}>
          <h2>
            {group.label} <span>{group.members.length}</span>
          </h2>
          <div className="staffGrid">
            {group.members.map((member) => (
              <MemberCard
                key={member.id}
                name={member.name}
                position={member.position}
                description={member.description}
                role={member.role}
              />
            ))}
          </div>
        </section>
      ))}

      {!failed && !hasAny && (
        <div className="staffEmpty">
          <p>Участников по этому запросу нет.</p>
          <button type="button" onClick={() => setQuery("")}>
            Показать всех
          </button>
        </div>
      )}
    </div>
  );
}
