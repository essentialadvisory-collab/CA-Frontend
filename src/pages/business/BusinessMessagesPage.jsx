import MessagesInbox from '../portal/MessagesInbox';
import BusinessLayout from './BusinessLayout';

export default function BusinessMessagesPage() {
  return (
    <BusinessLayout>
      <MessagesInbox mode="business" />
    </BusinessLayout>
  );
}
