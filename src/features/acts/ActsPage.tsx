import { Link } from 'react-router-dom';
import { Button, Card, EmptyState, PageHeader } from '@/components/ui';

export default function ActsPage() {
  return (
    <div>
      <PageHeader
        title="Акты об уничтожении"
        actions={<Link to="/acts/import"><Button>Новый акт</Button></Link>}
      />
      <Card>
        <EmptyState message="Список актов пуст." />
      </Card>
    </div>
  );
}
