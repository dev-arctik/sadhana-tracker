<!-- README.md of the private backup repository (ops/backup/README.md in the app's repository) -->
<!-- How to bring a backup back. The workflow beside it makes a new encrypted backup every night. -->
# Sadhana backups

**This repository must stay private.** The backups hold the data of everybody. They are encrypted, but nobody else should have them.

In a backup: everybody's accounts, profiles, photos, cards, links and comments, the tables with their rules, and the list of database changes. Not in it: the settings of the Supabase project and its API keys.

## Restore

Practise this with a new, free Supabase project, before you need it. Delete that project afterwards, because it holds real data.

1. Install the tools:

   ```bash
   brew install age libpq && brew link --force libpq
   ```

2. On GitHub open **Actions → Backup**, choose the night, and download the file under **Artifacts**. Unzip it. It holds `sadhana-DATE.tar.gz.age`.
3. Make a **new** project in Supabase and leave it empty. Copy its address under **Connect → Session pooler**, with its password in it. The file `supabase-ca.crt` has to lie beside `restore.sh`.
4. Put the private key file where you can find it, go to the folder of this repository, and run this with your own paths. It asks for the address and does not show it.

   ```bash
   ./restore.sh ~/Downloads/sadhana-DATE.tar.gz.age ~/sadhana-backup-key.txt
   ```

   It says how many accounts, profiles and cards came back. If anything goes wrong, nothing was changed.
5. Delete the downloaded file and the key file from your Mac again.

## When it was not only practice

- Set up Google sign-in, the redirect address `sadhana://auth-callback` and the API settings in the new project again.
- The app knows only the old project. Change the two `EXPO_PUBLIC_SUPABASE_` variables of the app's repository and make a new release. Everybody has to sign in again.
- Change `SUPABASE_DB_URL` here, or the nightly backup fails.
- **Somebody who deleted the account after that night is back in the new project.** Delete those accounts again.

Look at the numbers that `restore.sh` shows. Encryption keeps others from reading a backup, but it does not prove who made it: somebody who got into this GitHub account could put a false one here. It could not run anything on your Mac, but its data would be wrong. If you have that suspicion, take a backup from before.

Cards that were written after that night are not in the backup.
