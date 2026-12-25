<?php

namespace Tests\Feature;

use App\Filament\Pages\Auth\EditProfile;
use App\Models\User;
use Filament\Facades\Filament;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Livewire\Livewire;
use Tests\TestCase;

class ChangePasswordTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Filament::setCurrentPanel('admin');
    }

    public function test_every_role_can_open_the_change_password_page(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'sales']))
            ->get('/admin/profile')
            ->assertOk()
            ->assertSee('New password')
            ->assertSee('Email');
    }

    public function test_password_changes_only_with_the_current_password(): void
    {
        $user = User::factory()->create(['role' => 'editor', 'password' => Hash::make('old-Password-123')]);
        $this->actingAs($user);

        Livewire::test(EditProfile::class)
            ->fillForm(['password' => 'new-Password-456', 'passwordConfirmation' => 'new-Password-456', 'currentPassword' => 'wrong-password'])
            ->call('save')
            ->assertHasFormErrors(['currentPassword']);
        $this->assertTrue(Hash::check('old-Password-123', $user->fresh()->password));

        Livewire::test(EditProfile::class)
            ->fillForm(['password' => 'new-Password-456', 'passwordConfirmation' => 'new-Password-456', 'currentPassword' => 'old-Password-123'])
            ->call('save')
            ->assertHasNoFormErrors();
        $this->assertTrue(Hash::check('new-Password-456', $user->fresh()->password));
        $this->assertFalse(Hash::check('old-Password-123', $user->fresh()->password));
    }

    public function test_a_new_password_needs_letters_and_numbers(): void
    {
        $user = User::factory()->create(['role' => 'editor', 'password' => Hash::make('old-Password-123')]);
        $this->actingAs($user);

        Livewire::test(EditProfile::class)
            ->fillForm(['password' => 'abcdefghijkl', 'passwordConfirmation' => 'abcdefghijkl', 'currentPassword' => 'old-Password-123'])
            ->call('save')
            ->assertHasFormErrors(['password']);
        $this->assertTrue(Hash::check('old-Password-123', $user->fresh()->password));
    }

    public function test_login_email_changes_only_with_the_current_password(): void
    {
        $user = User::factory()->create(['role' => 'editor', 'email' => 'editor@example.com', 'password' => Hash::make('old-Password-123')]);
        $this->actingAs($user);

        Livewire::test(EditProfile::class)
            ->fillForm(['email' => 'editor-new@example.com', 'currentPassword' => 'wrong-password'])
            ->call('save')
            ->assertHasFormErrors(['currentPassword']);
        $this->assertSame('editor@example.com', $user->fresh()->email);

        Livewire::test(EditProfile::class)
            ->fillForm(['email' => 'editor-new@example.com', 'currentPassword' => 'old-Password-123'])
            ->call('save')
            ->assertHasNoFormErrors();
        $this->assertSame('editor-new@example.com', $user->fresh()->email);
    }

    public function test_login_email_must_stay_unique(): void
    {
        User::factory()->create(['email' => 'taken@example.com', 'role' => 'sales']);
        $user = User::factory()->create(['role' => 'editor', 'email' => 'editor@example.com', 'password' => Hash::make('old-Password-123')]);
        $this->actingAs($user);

        Livewire::test(EditProfile::class)
            ->fillForm(['email' => 'taken@example.com', 'currentPassword' => 'old-Password-123'])
            ->call('save')
            ->assertHasFormErrors(['email']);
        $this->assertSame('editor@example.com', $user->fresh()->email);
    }

    public function test_profile_cannot_change_role(): void
    {
        $user = User::factory()->create(['role' => 'editor', 'password' => Hash::make('old-Password-123')]);
        $this->actingAs($user);

        Livewire::test(EditProfile::class)
            ->set('data.role', 'admin')
            ->fillForm(['name' => 'Updated Editor', 'currentPassword' => 'old-Password-123'])
            ->call('save')
            ->assertHasNoFormErrors();

        $this->assertSame('editor', $user->fresh()->role);
        $this->assertSame('Updated Editor', $user->fresh()->name);
    }

    public function test_password_change_rotates_the_remember_token(): void
    {
        $user = User::factory()->create(['role' => 'editor', 'password' => Hash::make('old-Password-123'), 'remember_token' => 'old-remember-token']);
        $this->actingAs($user);

        Livewire::test(EditProfile::class)
            ->fillForm(['password' => 'new-Password-456', 'passwordConfirmation' => 'new-Password-456', 'currentPassword' => 'old-Password-123'])
            ->call('save')
            ->assertHasNoFormErrors();

        $this->assertNotSame('old-remember-token', $user->fresh()->remember_token);
    }

    public function test_site_settings_links_to_the_change_password_page(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']))
            ->get('/admin/manage-site')
            ->assertOk()
            ->assertSee('Change password')
            ->assertSee('/admin/profile');
    }
}
