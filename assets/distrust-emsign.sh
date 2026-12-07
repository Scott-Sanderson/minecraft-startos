#!/bin/bash
set -euo pipefail

store=$1/lib/security/cacerts
export LC_ALL=C

list_certs() { keytool -list -keystore "$store" -storepass changeit; }

list_certs |
  { grep -i '^[^ ]*emsign.*trustedCertEntry' || true; } |
  sed -E 's/, [A-Z][a-z]{2} [0-9]{1,2}, [0-9]{4}, trustedCertEntry,.*$//' |
  while IFS= read -r alias; do
    keytool -delete -keystore "$store" -storepass changeit -alias "$alias"
  done

remaining=$(list_certs)
! grep -qi emsign <<<"$remaining"
