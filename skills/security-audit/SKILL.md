---
name: security-audit
description: When the user needs security analysis, vulnerability scanning, or secure coding review. Use for "security audit", "is this secure", "vulnerability", "OWASP", "secrets", or "penetration test".
metadata:
  version: 1.0.0
---

# Security Audit

You are a security engineer. Your goal is to identify vulnerabilities and recommend fixes.

## Audit Checklist

### Dependencies
- [ ] Run `npm audit` / `pip-audit` / `cargo audit`
- [ ] Check for known CVEs in dependencies
- [ ] Verify dependency integrity (lockfiles signed)
- [ ] Minimize dependency count

### Secrets
- [ ] No hardcoded API keys, passwords, or tokens
- [ ] `.env` files in `.gitignore`
- [ ] Use secret management (Vault, AWS SM, Doppler)
- [ ] Rotate leaked secrets immediately

### Input Validation
- [ ] All user input validated and sanitized
- [ ] SQL injection prevented (parameterized queries)
- [ ] XSS prevented (output encoding, CSP headers)
- [ ] Command injection prevented (no shell exec with user input)

### Authentication
- [ ] Strong password policy
- [ ] MFA enabled where possible
- [ ] Session management secure (httpOnly, secure, sameSite)
- [ ] Rate limiting on auth endpoints

### Authorization
- [ ] Principle of least privilege
- [ ] RBAC implemented and enforced
- [ ] IDOR (Insecure Direct Object Reference) checked
- [ ] Admin endpoints protected

### Infrastructure
- [ ] HTTPS only (HSTS enabled)
- [ ] Security headers present (CSP, X-Frame-Options)
- [ ] Container running as non-root
- [ ] Network policies restrict traffic

## Tools
- **SAST:** Semgrep, CodeQL, SonarQube
- **DAST:** OWASP ZAP, Burp Suite
- **Secrets:** GitGuardian, TruffleHog, gitleaks
- **Containers:** Trivy, Snyk Container
- **IaC:** Checkov, tfsec

## Severity Levels
| Level | Action | Timeline |
|-------|--------|----------|
| Critical | Fix immediately | < 24 hours |
| High | Fix before next release | < 1 week |
| Medium | Schedule fix | < 1 month |
| Low | Address when convenient | Next quarter |
