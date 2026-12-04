import ParticleHero from "./components/particle-hero";
import HammyInstall from "./components/hammy-install";
import {
  Navigation,
  MotionLayer,
  Architecture,
  ProjectDemo,
  SkillExplorer,
} from "./components/experience";
import {
  CountUp,
  Expandable,
  ProjectIndex,
  ProjectStage,
} from "./components/showcase";
import { profile, skills, interests, caseStudies } from "./content";

type Vars = React.CSSProperties & Record<`--${string}`, string | number>;

function ProjectLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      className="project-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-magnetic
    >
      <span className="project-link-label">{children}</span>
      <span className="project-link-icon" aria-hidden="true">
        <span>↗</span>
        <span>↗</span>
      </span>
    </a>
  );
}

function SectionLabel({
  n,
  children,
}: {
  n: string;
  children: React.ReactNode;
}) {
  return (
    <div className="section-label mono reveal">
      <span className="accent">[ {n} ]</span>
      <span className="section-label-rule" aria-hidden="true" />
      {children}
    </div>
  );
}

/** Each line slides up from behind its own mask once the heading enters. */
function Lines({ lines, muted = [1] }: { lines: string[]; muted?: number[] }) {
  return lines.map((line, i) => (
    <span className="line" key={i}>
      <span
        className={muted.includes(i) ? "line-inner dim" : "line-inner"}
        style={{ "--i": i } as Vars}
      >
        {line}
      </span>
    </span>
  ));
}

const disciplines = [
  "BACKEND ENGINEERING",
  "REAL-TIME SYSTEMS",
  "DEVELOPER TOOLS",
  "FULL-STACK PRODUCTS",
];

export default function Home() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <MotionLayer />
      <Navigation />
      <main id="main">
        <ParticleHero resume={profile.resume} />
        <div className="discipline-strip mono">
          <div className="marquee">
            {[0, 1].map((copy) => (
              <div
                className="marquee-group"
                key={copy}
                aria-hidden={copy === 1 || undefined}
              >
                {disciplines.map((item) => (
                  <span key={item}>
                    {item}
                    <i aria-hidden="true">✳</i>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <section id="work" className="work-section section-space">
          <div className="shell">
            <SectionLabel n="01">
              SELECTED WORK / FOUR DIFFERENT CHALLENGES
            </SectionLabel>
            <div className="section-heading reveal reveal-lines">
              <h2 className="split">
                <Lines
                  lines={["Ideas are good.", "Working software is better."]}
                />
              </h2>
              <p>
                From construction sites to shared code editors.
                <br />A selection of things I have built.
              </p>
            </div>
            <ProjectIndex
              items={caseStudies.map(({ slug, project, type }) => ({
                slug,
                name: project.name,
                type,
                tech: project.tech,
              }))}
            />
          </div>
          {caseStudies.map(
            (
              { project, slug, label, type, title, challenge, solution, system },
              i,
            ) => (
              <article
                className={"case case-" + slug}
                id={"case-" + slug}
                key={slug}
                aria-labelledby={"case-title-" + slug}
              >
                <div className="shell">
                  <header className="case-head reveal reveal-lines">
                    <span className="case-num" aria-hidden="true">
                      0{i + 1}
                    </span>
                    <div className="case-kicker mono">
                      <span className="accent">
                        0{i + 1} / {label}
                      </span>
                      <span>{type}</span>
                    </div>
                    <h3 className="case-title split" id={"case-title-" + slug}>
                      <Lines lines={[project.name]} muted={[]} />
                    </h3>
                    <p className="case-tag">{project.tag}</p>
                  </header>
                  <div className="case-body">
                    <div className="case-story">
                      <h4 className="case-statement split reveal reveal-lines">
                        <Lines lines={title.split("\n")} />
                      </h4>
                      <div className="case-brief">
                        <section
                          className="reveal"
                          style={{ "--i": 1 } as Vars}
                        >
                          <span className="mono">THE CHALLENGE</span>
                          <p>{challenge}</p>
                        </section>
                        <section
                          className="reveal"
                          style={{ "--i": 2 } as Vars}
                        >
                          <span className="mono">MY CONTRIBUTION</span>
                          <p>{solution}</p>
                        </section>
                      </div>
                      <ul
                        className="tech-list reveal reveal-items"
                        aria-label={project.name + " technology stack"}
                      >
                        {project.tech.map((x, j) => (
                          <li key={x} style={{ "--i": j } as Vars}>
                            {x}
                          </li>
                        ))}
                      </ul>
                      <Expandable
                        className="reveal"
                        summary={
                          <>
                            Explore engineering details
                            <span className="mono muted">
                              {" "}
                              /{" "}
                              {
                                project.points.filter(
                                  (point) =>
                                    !point.includes("sub-200") &&
                                    !point.includes("10+"),
                                ).length
                              }{" "}
                              NOTES
                            </span>
                          </>
                        }
                      >
                        <ol className="case-points">
                          {project.points
                            .filter(
                              (point) =>
                                !point.includes("sub-200") &&
                                !point.includes("10+"),
                            )
                            .map((point, j) => (
                              <li key={point} style={{ "--i": j } as Vars}>
                                {point}
                              </li>
                            ))}
                        </ol>
                      </Expandable>
                      {project.links.length > 0 && (
                        <div className="project-links reveal">
                          {project.links.map(([name, url]) => (
                            <ProjectLink href={url} key={url}>
                              {name === "GitHub repository"
                                ? "Source code"
                                : name}
                            </ProjectLink>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="case-visual reveal">
                      <ProjectStage
                        slug={slug}
                        name={project.name}
                        system={system}
                      >
                        <ProjectDemo type={slug} />
                      </ProjectStage>
                      {slug === "hammy" && <HammyInstall />}
                    </div>
                  </div>
                </div>
              </article>
            ),
          )}
        </section>
        <section id="approach" className="approach-section section-space">
          <div className="shell">
            <SectionLabel n="02">BEHIND THE INTERFACE</SectionLabel>
            <div className="section-heading reveal reveal-lines">
              <h2 className="split">
                <Lines
                  lines={["A good interface.", "A better system underneath."]}
                />
              </h2>
              <p>
                I care about the part you don’t see:
                <br />
                contracts, access rules, and consistent data.
              </p>
            </div>
            <Architecture />
          </div>
        </section>
        <section id="about" className="about-section shell section-space">
          <SectionLabel n="03">THE HUMAN IN THE LOOP</SectionLabel>
          <div className="about-grid">
            <div className="about-heading reveal reveal-lines">
              <h2 className="split">
                <Lines lines={["Curious by default.", "Engineer by practice."]} />
              </h2>
              <div className="identity-mark" aria-hidden="true">
                t<span>m</span>
                <small>BASED IN DELHI, INDIA ↗</small>
              </div>
            </div>
            <div className="about-copy">
              <p className="large-copy reveal">
                I’m Tushar. I like turning complicated problems into software
                people can actually use.
              </p>
              <p className="reveal" style={{ "--i": 1 } as Vars}>
                I’m a B.Tech Information Technology student at MAIT, GGSIPU. My
                work spans React and Next.js interfaces, Node.js services,
                real-time applications, and AI-powered developer tools.
              </p>
              <p className="reveal" style={{ "--i": 2 } as Vars}>
                For teams, I bring clear communication and a willingness to
                untangle backend complexity. For founders, I bring an interest
                in turning a rough idea into a working product with a thoughtful
                foundation.
              </p>
              <div className="achievement-row reveal">
                <div>
                  <strong>
                    <CountUp value={600} />
                    <span className="unit">+</span>
                  </strong>
                  <p>
                    DSA problems solved
                    <br />
                    LeetCode & GeeksforGeeks
                  </p>
                </div>
                <div>
                  <strong>
                    <CountUp value={8.65} decimals={2} />
                    <span className="unit">/10</span>
                  </strong>
                  <p>
                    CGPA
                    <br />
                    MAIT, GGSIPU
                  </p>
                </div>
              </div>
              <Expandable summary="What keeps me curious" className="reveal">
                <ul className="interest-list">
                  {interests.map((x, i) => (
                    <li key={x} style={{ "--i": i } as Vars}>
                      {x}
                    </li>
                  ))}
                </ul>
              </Expandable>
            </div>
          </div>
          <div className="timeline">
            <div className="timeline-title reveal">
              <span className="mono accent">EXPERIENCE & EDUCATION</span>
              <h3>Learning by building.</h3>
            </div>
            <div className="timeline-items">
              <article className="timeline-item reveal">
                <span className="mono muted">JUN — AUG 2026</span>
                <h4>Full Stack Developer Intern</h4>
                <p className="employer">CommuSync / Qualifire</p>
                <p>
                  Built and maintained RESTful APIs for candidate management,
                  profile updates, and resume uploads. Implemented PDF/DOCX
                  uploads with Cloudinary and database integration.
                </p>
                <p>
                  Worked with Node.js, Express.js, MongoDB, and TypeScript in a
                  modular route / controller / service architecture,
                  contributing through Agile ceremonies, code reviews, and API
                  documentation.
                </p>
              </article>
              <article
                className="timeline-item reveal"
                style={{ "--i": 1 } as Vars}
              >
                <span className="mono muted">AUG 2023 — JUN 2027</span>
                <h4>B.Tech, Information Technology</h4>
                <p className="employer">
                  Maharaja Agrasen Institute of Technology
                </p>
                <p>
                  GGSIPU · CGPA 8.65 / 10. Developing foundations in data
                  structures, algorithms, databases, operating systems, and
                  computer networks.
                </p>
              </article>
            </div>
          </div>
        </section>
        <section id="skills" className="skills-section shell section-space">
          <SectionLabel n="04">TOOLS WITH A PURPOSE</SectionLabel>
          <div className="section-heading reveal reveal-lines">
            <h2 className="split">
              <Lines lines={["The right tool.", "For the real problem."]} />
            </h2>
            <p>
              Frameworks evolve.
              <br />
              Good engineering fundamentals stay.
            </p>
          </div>
          <SkillExplorer groups={skills} />
        </section>
        <section id="contact" className="contact-section section-space">
          <div className="shell">
            <SectionLabel n="05">NEXT, LET’S BUILD SOMETHING</SectionLabel>
            <p className="contact-availability reveal">
              <i className="status-dot" /> Open to engineering roles, freelance
              projects, and interesting technical problems.
            </p>
            <h2 className="split reveal reveal-lines">
              <span className="line">
                <span className="line-inner">Have a good</span>
              </span>
              <span className="line">
                <span className="line-inner" style={{ "--i": 1 } as Vars}>
                  <em>problem?</em>
                </span>
              </span>
              <span className="contact-arrow" aria-hidden="true">
                ↗
              </span>
            </h2>
            <a
              className="email-link reveal"
              href={"mailto:" + profile.email}
              data-magnetic
            >
              {profile.email}
              <span aria-hidden="true">↗</span>
            </a>
            <div className="contact-bottom">
              <p>Let’s talk through it.</p>
              <div className="social-links">
                <a
                  href={profile.links.github}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub ↗
                </a>
                <a
                  href={profile.links.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn ↗
                </a>
                <a
                  href={profile.resume}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Resume ↗
                </a>
                <a href={"tel:" + profile.phone}>Call ↗</a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="shell mono">
        <span>© 2026 TUSHAR MISHRA</span>
        <span>BUILT WITH INTENT.</span>
        <a href="#top">BACK TO TOP ↑</a>
      </footer>
    </>
  );
}
