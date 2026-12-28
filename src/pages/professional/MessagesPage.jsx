import MessagesInbox from '../portal/MessagesInbox';
import ProfessionalLayout from './ProfessionalLayout';

export default function MessagesPage() {
  return (
    <ProfessionalLayout>
      <MessagesInbox mode="professional" />
    </ProfessionalLayout>
  );
}
