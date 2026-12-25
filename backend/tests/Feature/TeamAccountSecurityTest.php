<?php

namespace Tests\Feature;

use App\Filament\Resources\Users\Pages\ManageUsers;
use App\Models\User;
use Filament\Actions\Testing\TestAction;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Livewire\Livewire;
use Tests\TestCase;

class TeamAccountSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Filament::setCurrentPanel('admin');
    }

    public function test_non_admins_cannot_open_team_accounts(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'editor']))
            ->get('/admin/users')
            ->assertForbidden();
    }

    public function test_admin_changing_own_login_needs_the_current_password(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'email' => 'admin@example.com', 'password' => Hash::make('old-Password-123')]);
        $this->actingAs($admin);

        Livewire::test(ManageUsers::class)
            ->callAction(TestAction::make('edit')->table($admin), [
                'name' => $admin->name,
                'email' => 'admin-new@example.com',
                'role' => 'admin',
                'currentPassword' => 'wrong-password',
            ])
            ->assertHasActionErrors(['currentPassword']);
        $this->assertSame('admin@example.com', $admin->fresh()->email);

        Livewire::test(ManageUsers::class)
            ->callAction(TestAction::make('edit')->table($admin), [
                'name' => $admin->name,
                'email' => 'admin-new@example.com',
                'role' => 'admin',
                'currentPassword' => 'old-Password-123',
            ])
            ->assertHasNoActionErrors();
        $this->assertSame('admin-new@example.com', $admin->fresh()->email);
    }

    public function test_admin_can_reset_another_members_password_with_confirmation(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $editor = User::factory()->create(['role' => 'editor', 'password' => Hash::make('old-Password-123'), 'remember_token' => 'old-remember-token']);
        $this->actingAs($admin);

        Livewire::test(ManageUsers::class)
            ->callAction(TestAction::make('edit')->table($editor), [
                'name' => $editor->name,
                'email' => $editor->email,
                'role' => 'editor',
                'password' => 'new-Password-456',
                'password_confirmation' => 'mismatch-Password-456',
            ])
            ->assertHasActionErrors(['password_confirmation']);
        $this->assertTrue(Hash::check('old-Password-123', $editor->fresh()->password));

        Livewire::test(ManageUsers::class)
            ->callAction(TestAction::make('edit')->table($editor), [
                'name' => $editor->name,
                'email' => $editor->email,
                'role' => 'editor',
                'password' => 'new-Password-456',
                'password_confirmation' => 'new-Password-456',
            ])
            ->assertHasNoActionErrors();

        $editor->refresh();
        $this->assertTrue(Hash::check('new-Password-456', $editor->password));
        $this->assertNotSame('old-remember-token', $editor->remember_token);
    }

    public function test_the_last_admin_cannot_be_demoted_or_deleted(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'password' => Hash::make('old-Password-123')]);
        User::factory()->create(['role' => 'editor']);
        $this->actingAs($admin);

        Livewire::test(ManageUsers::class)
            ->callAction(TestAction::make('edit')->table($admin), [
                'name' => $admin->name,
                'email' => $admin->email,
                'role' => 'editor',
                'currentPassword' => 'old-Password-123',
            ]);
        $this->assertSame('admin', $admin->fresh()->role);

        Livewire::test(ManageUsers::class)
            ->assertActionHidden(TestAction::make('delete')->table($admin));
        $this->assertDatabaseHas('users', ['id' => $admin->id, 'role' => 'admin']);
    }
}
