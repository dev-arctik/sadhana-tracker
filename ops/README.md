<!-- ops/README.md -->
<!-- What only the owner can do for releases and backups, step by step. The scripts beside it do the rest on GitHub. -->
# Releases and backups: the owner's steps

Never paste a password or a key into a chat, also not to Claude. Every command below is typed into the Terminal of your Mac. A password you type there stays invisible.

## Before you start

- The real Supabase project exists, with Google sign-in working.
- The app's name and its ID `com.devarctik.sadhana` are final. After the first release the ID can never change.
- You have a password manager.

## 1. Make the signing key (once, for ever)

Phones accept an update only when it is signed with the same key. **If this key is lost, everybody has to delete the app and install it again.**

1. In the password manager, make a new password of letters and numbers, at least 20 long. Name it "Sadhana signing key".
2. Run this. It asks for the password twice.

   ```bash
   keytool -genkeypair -storetype PKCS12 -keystore ~/sadhana-release.keystore -alias sadhana -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Sadhana"
   ```

3. Run this and keep the long line after `SHA256:`. It is the fingerprint, and it is not secret.

   ```bash
   keytool -list -v -keystore ~/sadhana-release.keystore -alias sadhana | grep SHA256:
   ```

4. Store the file `sadhana-release.keystore` from your home folder in **two separate places**, for example in the password manager and on a USB stick at home. Open both copies with the command of step 3, with the path of the copy, to see that they work.

## 2. Enter everything on GitHub

Open the repository `sadhana-tracker` on GitHub, then **Settings**.

**Environments → New environment**, name it exactly `release`:

- Tick **Required reviewers** and choose yourself. Leave "Prevent self-review" off.
- Under **Deployment branches and tags** choose "Selected branches and tags" and add the **tag** rule `v*`.
- Under **Environment secrets** add these four. Not under the general secrets, because those do not wait for your approval.

| Secret | Value |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | Run the command below, then paste |
| `ANDROID_KEYSTORE_PASSWORD` | The password from step 1 |
| `ANDROID_KEY_ALIAS` | `sadhana` |
| `ANDROID_KEY_PASSWORD` | The same password again |

```bash
base64 -i ~/sadhana-release.keystore | pbcopy
```

**Secrets and variables → Actions → Variables** (not Secrets) → New repository variable:

| Variable | Value |
|---|---|
| `ANDROID_CERT_SHA256` | The fingerprint from step 1 |
| `EXPO_PUBLIC_SUPABASE_URL` | Supabase: Project URL, begins with `https://` |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase: API Keys, the **publishable** one, begins with `sb_publishable_`. Never the secret one |
| `EXPO_PUBLIC_UPDATE_URL` | `https://github.com/dev-arctik/sadhana-tracker/releases/latest/download/latest.json` |

Then delete `sadhana-release.keystore` from your home folder, when both copies are safe, and copy any other word so the key leaves the clipboard.

## 3. Nightly backups

1. Install the locking tool and make the key pair:

   ```bash
   brew install age
   ```

   ```bash
   age-keygen -o ~/sadhana-backup-key.txt
   ```

   It shows the **public key**, which begins with `age1`. The file holds the private key. Only that file can open a backup, so store it in two places like the signing key, then delete it from your home folder.
2. On GitHub make a new repository `sadhana-backup`. Choose **Private**, and leave it private for ever. Put everything inside `ops/backup` into it, the hidden folder `.github` included.
3. In Supabase choose **Connect → Session pooler** and copy the address. Put your database password where it says `[YOUR-PASSWORD]`. If the password has other signs than letters and numbers, set a new one first under Database → Settings. On the same page, under **SSL Configuration**, download the certificate, name it `supabase-ca.crt` and put it into `sadhana-backup` beside `backup.sh`. It is not secret. With it the backup notices when somebody pretends to be Supabase.
4. In `sadhana-backup`: **Settings → Secrets and variables → Actions → New repository secret**:

   | Secret | Value |
   |---|---|
   | `SUPABASE_DB_URL` | The address with the password |
   | `BACKUP_ENCRYPTION_KEY` | The **public** key, begins with `age1` |

5. **Actions → Backup → Run workflow.** After some minutes it has a green tick and one file. It needs at least one person in the app.
6. Practise a restore once before others join. The guide is `README.md` in `ops/backup`.

GitHub writes you an email when a night fails. Each file is deleted after 30 days.

## 4. Each release

1. The new version is in `package.json`, and the words for the people are in `ops/release/release.json`. `minVersionCode` stays as it is, unless older apps would break.
2. The tag, for example `v1.0.0`, is put on that commit and pushed.
3. GitHub checks and builds for about half an hour, then asks for your approval: **Actions → Release → Review deployments → release → Approve**.
4. Under **Releases** there is now a draft. Install its APK on your own phone and try it.
5. **Edit → Publish release.** From now on the app tells everybody about it.
