<div align="center">

# 🛡️ DevSecOps by Sarvar Nadaf: course website

### The website of the free DevSecOps course, live at **[devsecops.sarvarnadaf.com](https://devsecops.sarvarnadaf.com)**

[![Live site](https://img.shields.io/badge/live-devsecops.sarvarnadaf.com-2dd4a3?style=for-the-badge)](https://devsecops.sarvarnadaf.com)
[![Hosted on GitHub Pages](https://img.shields.io/badge/hosted_on-GitHub_Pages-222?style=for-the-badge&logo=github)](https://pages.github.com/)
[![YouTube](https://img.shields.io/badge/YouTube-@sarvar--nadaf-ff0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@sarvar-nadaf)

</div>

---

## 🤔 What this is

**DevSecOps by Sarvar Nadaf** is a free, hands-on course for beginners: we build one production grade DevSecOps pipeline on AWS with open source tools, one stage per part, from the first commit to a canary release in prod.

This repo hosts the course **website**: 26 parts, 33 tools, 14 pipeline stages, a glossary and a search, on every screen size.

| You want | Go to |
|---|---|
| The course website | **https://devsecops.sarvarnadaf.com** |
| The videos | [YouTube @sarvar-nadaf](https://www.youtube.com/@sarvar-nadaf) |
| The articles | [Dev.to @sarvar_04](https://dev.to/sarvar_04) |

---

## 🧠 How it works

In the course, the website is a real Spring Boot app: it is the app our pipeline builds, tests, scans and deploys, part by part. This repo is its **static export** for GitHub Pages:

```mermaid
flowchart LR
  A[Spring Boot app<br/>course content + API] -->|tools/build.py| B[site/<br/>HTML, CSS, JS + api/*.json]
  B -->|push to main| C[GitHub Actions<br/>checks + deploy]
  C --> D[GitHub Pages]
  D -->|CNAME via Route 53| E[devsecops.sarvarnadaf.com]
```

`tools/build.py` starts the app's jar, saves every API response as a JSON file, adds one page per route (so links like `/tools/trivy` open directly), and moves the search into the browser. No server needed.

```bash
python3 tools/build.py /path/to/devsecops-course-site.jar site
cd site && python3 -m http.server 8080      # preview at http://localhost:8080
```

```
.
├── site/                      # the published website (generated)
├── tools/build.py             # app jar -> static site
└── .github/workflows/pages.yml
```

---

## 📝 License

MIT, see [LICENSE](LICENSE).

---

<div align="center">

**Sarvar Nadaf** · AWS Community Builder

[![Website](https://img.shields.io/badge/Website-sarvarnadaf.com-2dd4a3?style=flat-square)](https://sarvarnadaf.com)
[![YouTube](https://img.shields.io/badge/YouTube-sarvar--nadaf-ff0000?style=flat-square&logo=youtube&logoColor=white)](https://www.youtube.com/@sarvar-nadaf)
[![GitHub](https://img.shields.io/badge/GitHub-simplynadaf-222?style=flat-square&logo=github)](https://github.com/simplynadaf)
[![Dev.to](https://img.shields.io/badge/Dev.to-sarvar__04-0a0a0a?style=flat-square&logo=devdotto)](https://dev.to/sarvar_04)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-sarvar04-0a66c2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/sarvar04/)
[![X](https://img.shields.io/badge/X-SarvarN__04-000?style=flat-square&logo=x)](https://x.com/SarvarN_04)
[![Instagram](https://img.shields.io/badge/Instagram-buildwithsarvar-e4405f?style=flat-square&logo=instagram&logoColor=white)](https://www.instagram.com/buildwithsarvar/)
[![Facebook](https://img.shields.io/badge/Facebook-Page-1877f2?style=flat-square&logo=facebook&logoColor=white)](https://www.facebook.com/61597673197019/)
[![AWS Builder](https://img.shields.io/badge/AWS_Builder-@sarvar-ff9900?style=flat-square&logo=amazonaws)](https://builder.aws.com/community/@sarvar)

⭐ If the course helps you, star the repo!

</div>
