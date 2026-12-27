<?php

namespace Tests\Feature;

use App\Filament\Resources\LandingPages\Pages\EditLandingPage;
use App\Models\Author;
use App\Models\LandingPage;
use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Livewire\Livewire;
use Tests\TestCase;

class WebsiteAuditRegressionTest extends TestCase
{
    use RefreshDatabase;

    public function test_disabling_landing_form_fields_preserves_their_settings(): void
    {
        $this->actingAs(User::factory()->create(['role' => 'admin']));
        $settings = [
            'show_company' => true,
            'company_label' => 'Your business',
            'company_required' => true,
            'show_certification' => true,
            'certification_label' => 'Your approval',
            'certification' => 'BIS CRS',
        ];
        $page = LandingPage::create([
            'title' => 'BIS certification',
            'path' => 'lp/audit-bis',
            'status' => 'published',
            'content' => ['hero' => ['headline' => 'BIS certification', ...$settings]],
        ]);

        $edit = Livewire::test(EditLandingPage::class, ['record' => $page->id]);
        $edit->set('data.content.hero.show_company', false)
            ->set('data.content.hero.show_certification', false)
            ->call('save')->assertHasNoFormErrors();

        $hero = $page->fresh()->content['hero'];
        $this->assertFalse((bool) $hero['show_company']);
        $this->assertFalse((bool) $hero['show_certification']);
        foreach (['company_label', 'company_required', 'certification_label', 'certification'] as $key) {
            $this->assertEquals($settings[$key], $hero[$key] ?? null, $key);
        }

        Livewire::test(EditLandingPage::class, ['record' => $page->id])
            ->set('data.content.hero.show_company', true)
            ->set('data.content.hero.show_certification', true)
            ->call('save')->assertHasNoFormErrors();
        $hero = $page->fresh()->content['hero'];
        foreach ($settings as $key => $value) {
            $this->assertEquals($value, $hero[$key] ?? null, $key);
        }
    }

    public function test_unpublished_authors_keep_their_byline_without_linking_to_a_missing_profile(): void
    {
        $author = Author::create(['name' => 'Audit Author', 'slug' => 'audit-author', 'is_published' => true]);
        Post::create([
            'type' => 'blog', 'title' => 'Audit article', 'slug' => 'audit-article', 'content' => '<p>Article</p>',
            'status' => 'published', 'published_at' => now()->subDay(), 'author_id' => $author->id,
            'seo' => ['reviewer_id' => $author->id],
        ]);

        $this->getJson('/api/v1/posts/blog/audit-article')->assertOk()
            ->assertJsonPath('data.author.url', '/author/audit-author')
            ->assertJsonPath('data.seo.reviewerUrl', 'https://instacertify.com/author/audit-author');

        $author->update(['is_published' => false]);
        $this->getJson('/api/v1/authors/audit-author')->assertNotFound();
        $this->getJson('/api/v1/posts/blog/audit-article')->assertOk()
            ->assertJsonPath('data.author.name', 'Audit Author')
            ->assertJsonPath('data.author.url', '/about')
            ->assertJsonMissingPath('data.seo.reviewerUrl');
    }

    public function test_author_profile_lists_every_published_article(): void
    {
        $author = Author::create(['name' => 'Audit Author', 'slug' => 'audit-author', 'is_published' => true]);
        for ($i = 1; $i <= 52; $i++) {
            Post::create([
                'type' => 'blog', 'title' => "Article {$i}", 'slug' => "article-{$i}", 'content' => '<p>Article</p>',
                'status' => $i === 52 ? 'draft' : 'published', 'published_at' => now()->subDay(), 'author_id' => $author->id,
            ]);
        }

        $this->getJson('/api/v1/authors/audit-author')->assertOk()->assertJsonCount(51, 'data.posts');
    }
}
