import { withSondiPageMetadata } from "@/lib/sondi-page-metadata";
import Link from "next/link";
import DeletionRequest from "../DeletionRequest";

export const metadata = withSondiPageMetadata({
  title: "Διαγραφή λογαριασμού | SONDI.BG",
  description: "Αίτημα διαγραφής λογαριασμού και προσωπικών δεδομένων SONDI.BG.",
  alternates: { canonical: "/delete-account/el" },
}, "/delete-account/el");

export default function GreekDeleteAccountPage() {
  return (
    <main lang="el" className="min-h-screen bg-[#f3f9fa] px-4 py-12">
      <article className="mx-auto max-w-3xl rounded-[28px] border border-[#d8e8ea] bg-white p-6 shadow-lg sm:p-10">

        <div className="text-xs font-bold tracking-widest text-[#177f98]">
          SONDI.BG
        </div>

        <h1 className="mt-3 text-3xl font-bold text-[#173f48]">
          Διαγραφή λογαριασμού
        </h1>

        <p className="mt-5 leading-7 text-[#526c73]">
          Αυτή η σελίδα προορίζεται για τους χρήστες του ιστοτόπου
          και της εφαρμογής SONDI.BG για υπόγεια ύδατα.
          Μπορείτε να ζητήσετε την οριστική διαγραφή του λογαριασμού
          σας και των σχετικών προσωπικών δεδομένων.
        </p>

        <section className="mt-8">
          <h2 className="text-xl font-bold text-[#173f48]">
            Πώς να υποβάλετε αίτημα
          </h2>
          <ol className="mt-4 list-decimal space-y-3 pl-6 text-[#526c73]">
            <li>Συνδεθείτε στον λογαριασμό σας στο SONDI.BG.</li>
            <li>Διαβάστε τις πληροφορίες σχετικά με τη διαγραφή.</li>
            <li>Επιβεβαιώστε και υποβάλετε το αίτημα παρακάτω.</li>
          </ol>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-bold text-[#173f48]">
            Ποια δεδομένα υπόκεινται σε διαγραφή
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-[#526c73]">
            <li>Λογαριασμός, email και προφίλ χρήστη.</li>
            <li>Αποθηκευμένες αναλύσεις και σχετικά έγγραφα PDF.</li>
            <li>Αιτήματα υπηρεσιών και επαγγελματικά προφίλ.</li>
            <li>Δημοσιεύσεις φόρουμ, προσωπικά μηνύματα και συνημμένα.</li>
            <li>Ρυθμίσεις, δικαιώματα πρόσβασης και αναγνωριστικά ειδοποιήσεων.</li>
          </ul>
        </section>

        <section className="mt-8 rounded-2xl border border-[#ead7a3] bg-[#fff9eb] p-5 text-sm leading-7 text-[#79602b]">
          Η διαγραφή είναι μη αναστρέψιμη. Μετά την επεξεργασία
          του αιτήματος θα χάσετε την πρόσβαση στον λογαριασμό σας
          και στο σχετικό περιεχόμενο. Κατεβάστε εκ των προτέρων
          τα απαραίτητα έγγραφα.

          Το SONDI.BG είναι δωρεάν πλατφόρμα και δεν απαιτεί
          συνδρομή επί πληρωμή. Για ερωτήσεις σχετικά με
          προηγούμενες συναλλαγές, επικοινωνήστε με το info@sondi.bg.
          Τυχόν παλαιά ενεργή συνδρομή σε εξωτερικό πάροχο
          πρέπει να ακυρωθεί χωριστά.
        </section>

        <section className="mt-8 text-[#526c73]">
          <h2 className="text-xl font-bold text-[#173f48]">
            Προθεσμίες και διατήρηση δεδομένων
          </h2>
          <p className="mt-4 leading-7">
            Τα αιτήματα εξετάζονται μετά την επαλήθευση της
            ταυτότητας και της ιδιοκτησίας του λογαριασμού,
            εντός των εφαρμοστέων νόμιμων προθεσμιών.
            Δεδομένα για τα οποία υπάρχει νομική υποχρέωση
            διατήρησης ή άλλη εφαρμοστέα βάση μπορούν να
            διατηρούνται μόνο για το απαραίτητο χρονικό διάστημα.
            Κατά την εξέταση του αιτήματος θα ενημερωθείτε
            για τις εφαρμοστέες εξαιρέσεις και προθεσμίες.
          </p>
        </section>

        <DeletionRequest greek />

        <section className="mt-8 border-t border-[#d8e8ea] pt-6">
          <h2 className="text-xl font-bold text-[#173f48]">
            Δεν έχετε πρόσβαση στον λογαριασμό σας;
          </h2>

          <p className="mt-3 leading-7 text-[#526c73]">
            Στείλτε αίτημα στο info@sondi.bg αναφέροντας
            το email του λογαριασμού που επιθυμείτε να διαγραφεί.
            Θα πραγματοποιηθεί επαλήθευση της ιδιοκτησίας του.
            Μην αποστέλλετε κωδικούς πρόσβασης ή στοιχεία πληρωμής.
          </p>

          <a
            href="mailto:info@sondi.bg?subject=SONDI.BG%20-%20Account%20deletion"
            className="mt-4 inline-block rounded-xl border border-[#b9d7dc] px-5 py-3 font-bold text-[#177f98]"
          >
            Αποστολή αιτήματος μέσω email
          </a>
        </section>

        <div className="mt-8 border-t border-[#d8e8ea] pt-5">
          <Link href="/privacy/el" className="font-semibold text-[#177f98] underline">
            Πολιτική απορρήτου
          </Link>
        </div>
      </article>
    </main>
  );
}