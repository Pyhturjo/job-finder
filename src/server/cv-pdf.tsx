import path from "node:path";
import { Document, Font, Link, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { getDocumentProxy } from "unpdf";
import {
  cvWords, type Person, writeAvailability, writeLevel, writePeriod, writePermit,
} from "@/lib/documents/words";
import type { CvContent, DocumentLanguage, Entry } from "@/lib/tailor";

// The font is part of the PDF, so ä, ö, ü and ß look right on every computer.
const font = (file: string) => path.join(process.cwd(), "assets", "fonts", file);
Font.register({
  family: "Plex",
  fonts: [
    { src: font("IBMPlexSans-Regular.ttf") },
    { src: font("IBMPlexSans-SemiBold.ttf"), fontWeight: 600 },
  ],
});
// Words are never split, so copied text stays right.
Font.registerHyphenationCallback((word) => [word]);

const accent = "#1f3a93";
const grey = "#4b5263";
const styles = StyleSheet.create({
  page: {
    fontFamily: "Plex", fontSize: 10, lineHeight: 1.35, color: "#15171f",
    paddingVertical: 36, paddingHorizontal: 46,
  },
  name: { fontSize: 20, fontWeight: 600, lineHeight: 1.2, marginBottom: 2 },
  grey: { color: grey },
  link: { color: accent, textDecoration: "none" },
  heading: {
    fontSize: 11.5, fontWeight: 600, color: accent, marginTop: 10, marginBottom: 4,
    borderBottomWidth: 0.75, borderBottomColor: accent, paddingBottom: 1,
  },
  entry: { marginBottom: 5 },
  row: { flexDirection: "row" },
  grow: { flexGrow: 1, flexShrink: 1, flexBasis: 0 },
  left: { width: 112, paddingRight: 8, color: grey },
  right: { paddingLeft: 10, color: grey },
  strong: { fontWeight: 600 },
  dot: { width: 10 },
});

const shortLink = (link: string) => link.replace(/^https:\/\/(?:www\.)?/, "").replace(/\/$/, "");
const Links = ({ links }: { links: string[] }) =>
  links.map((link, index) => (
    <Text key={link}>
      {index > 0 && " · "}
      <Link src={link} style={styles.link}>{shortLink(link)}</Link>
    </Text>
  ));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <Text style={styles.heading} minPresenceAhead={30}>{title}</Text>
      {children}
    </View>
  );
}

function EntryText({ entry }: { entry: Entry }) {
  return (
    <>
      {entry.organisation && <Text style={styles.grey}>{entry.organisation}</Text>}
      {entry.details.map((detail, index) => (
        <View key={index} style={styles.row}>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.grow}>{detail}</Text>
        </View>
      ))}
      {entry.links.length > 0 && <Text><Links links={entry.links} /></Text>}
    </>
  );
}

// English: the date is on the right. German: it is on the left, as in a
// "tabellarischer Lebenslauf".
function Entries({ entries, language }: { entries: Entry[]; language: DocumentLanguage }) {
  return entries.map((entry) => {
    const period = writePeriod(entry, language);
    return (
      <View key={entry.itemId} style={styles.entry} wrap={false}>
        {language === "de" ? (
          <View style={styles.row}>
            <Text style={styles.left}>{period}</Text>
            <View style={styles.grow}>
              <Text style={styles.strong}>{entry.title}</Text>
              <EntryText entry={entry} />
            </View>
          </View>
        ) : (
          <>
            <View style={styles.row}>
              <Text style={[styles.strong, styles.grow]}>{entry.title}</Text>
              {period !== "" && <Text style={styles.right}>{period}</Text>}
            </View>
            <EntryText entry={entry} />
          </>
        )}
      </View>
    );
  });
}

function Facts({ rows, language }: { rows: [string, ReactNode][]; language: DocumentLanguage }) {
  return rows.map(([name, value]) =>
    language === "de" ? (
      <View key={name} style={styles.row}>
        <Text style={styles.left}>{name}</Text>
        <Text style={styles.grow}>{value}</Text>
      </View>
    ) : (
      <Text key={name}>
        <Text style={styles.strong}>{name}: </Text>
        {value}
      </Text>
    ),
  );
}

function CvDocument({ content, person, language }: CvInput) {
  const words = cvWords[language];
  const { address, phone, email, links } = person;
  const availability = writeAvailability(person, language);
  const permit = writePermit(person, language);

  const profile = content.summary && (
    <Section key="profile" title={words.profile}><Text>{content.summary}</Text></Section>
  );
  const entries = (key: "education" | "projects" | "experience") =>
    content[key].length > 0 && (
      <Section key={key} title={words[key]}>
        <Entries entries={content[key]} language={language} />
      </Section>
    );
  const skills = content.skills.length > 0 && (
    <Section key="skills" title={words.skills}>
      <Facts
        language={language}
        rows={content.skills.map((group) => [group.title, group.skills.join(", ")])}
      />
    </Section>
  );
  const languages = content.languages.length > 0 && (
    <Section key="languages" title={words.languages}>
      {language === "de" ? (
        <Facts
          language={language}
          rows={content.languages.map((item) => [item.title, writeLevel(item.level, language)])}
        />
      ) : (
        <Text>
          {content.languages
            .map((item) => `${item.title} (${writeLevel(item.level, language)})`)
            .join(", ")}
        </Text>
      )}
    </Section>
  );

  return (
    <Document title={`${words.file} ${person.fullName ?? ""}`.trim()} author={person.fullName ?? undefined} language={language}>
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{person.fullName ?? ""}</Text>
        {language === "en" ? (
          <>
            <Text style={styles.grey}>{[address, phone, email].filter(Boolean).join(" · ")}</Text>
            {links.length > 0 && <Text><Links links={links} /></Text>}
            <Text style={styles.grey}>{words.available} {availability}</Text>
            {permit && <Text style={styles.grey}>{words.permit}: {permit}</Text>}
            {profile}
            {entries("education")}
            {skills}
            {entries("projects")}
            {entries("experience")}
            {languages}
          </>
        ) : (
          <>
            <Section title={words.personal}>
              <Facts
                language={language}
                rows={(
                  [
                    [words.address, address],
                    [words.phone, phone],
                    [words.email, email],
                    [words.links, links.length > 0 && <Links links={links} />],
                    [words.available, availability],
                    [words.permit, permit],
                  ] as [string, ReactNode][]
                ).filter(([, value]) => value)}
              />
            </Section>
            {profile}
            {entries("education")}
            {entries("experience")}
            {entries("projects")}
            {skills}
            {languages}
          </>
        )}
      </Page>
    </Document>
  );
}

type CvInput = { content: CvContent; person: Person; language: DocumentLanguage };

export async function renderCv(input: CvInput): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await renderToBuffer(<CvDocument {...input} />));
}

export async function countPages(pdf: Uint8Array): Promise<number> {
  // unpdf takes the bytes away from us, so it gets a copy.
  return (await getDocumentProxy(new Uint8Array(pdf))).numPages;
}
