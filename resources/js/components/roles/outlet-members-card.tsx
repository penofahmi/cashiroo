import { useForm } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { OutletMember, RoleItem } from '@/types';

export function OutletMembersCard({
    roles,
    members,
}: {
    roles: RoleItem[];
    members: OutletMember[];
}) {
    const memberForm = useForm({
        email: '',
        role_id: roles[0] ? String(roles[0].id) : '',
    });

    const submitMember = (event: React.FormEvent) => {
        event.preventDefault();
        memberForm.post('/roles/assign-member', {
            preserveScroll: true,
            onSuccess: () => memberForm.reset('email'),
        });
    };

    return (
        <Card className="h-fit">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <UserPlus className="size-4 text-primary" />
                    Anggota Outlet
                </CardTitle>
                <CardDescription>
                    Tugaskan akun pengguna ke role yang sesuai untuk outlet ini.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <form onSubmit={submitMember} className="space-y-3">
                    <div className="grid gap-1.5">
                        <Label htmlFor="member-email">Email Pengguna</Label>
                        <Input
                            id="member-email"
                            type="email"
                            value={memberForm.data.email}
                            onChange={(e) =>
                                memberForm.setData('email', e.target.value)
                            }
                            placeholder="kasir@cashiroo.local"
                            required
                        />
                        <InputError message={memberForm.errors.email} />
                    </div>

                    <div className="grid gap-1.5">
                        <Label>Role</Label>
                        <Select
                            value={memberForm.data.role_id}
                            onValueChange={(value) =>
                                memberForm.setData('role_id', value)
                            }
                        >
                            <SelectTrigger>
                                <SelectValue placeholder="Pilih role" />
                            </SelectTrigger>
                            <SelectContent>
                                {roles.map((role) => (
                                    <SelectItem
                                        key={role.id}
                                        value={String(role.id)}
                                    >
                                        {role.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={memberForm.errors.role_id} />
                    </div>

                    <Button
                        type="submit"
                        size="sm"
                        className="w-full"
                        disabled={memberForm.processing}
                    >
                        Simpan Akses Anggota
                    </Button>
                </form>

                <Separator />

                <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground uppercase">
                        Daftar Pengguna ({members.length})
                    </p>
                    {members.map((member) => {
                        const assignedRole = roles.find(
                            (role) => role.id === member.role_id,
                        );

                        return (
                            <div
                                key={member.id}
                                className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs"
                            >
                                <div className="min-w-0">
                                    <p className="truncate font-medium">
                                        {member.name}
                                    </p>
                                    <p className="truncate text-muted-foreground">
                                        {member.email}
                                    </p>
                                </div>
                                <Badge variant="secondary">
                                    {assignedRole?.name ??
                                        (member.is_super_admin
                                            ? 'Super Admin'
                                            : '-')}
                                </Badge>
                            </div>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}
