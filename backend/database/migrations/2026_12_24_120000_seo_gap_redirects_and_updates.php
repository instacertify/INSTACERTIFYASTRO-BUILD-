<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->string('notification_number', 120)->nullable()->after('excerpt');
            $table->string('government_source', 500)->nullable()->after('notification_number');
            $table->date('effective_date')->nullable()->after('government_source');
            $table->json('affected_products')->nullable()->after('effective_date');
            $table->text('technical_explanation')->nullable()->after('affected_products');
            $table->json('related_service_paths')->nullable()->after('technical_explanation');
        });
    }

    public function down(): void
    {
        Schema::table('posts', function (Blueprint $table) {
            $table->dropColumn([
                'notification_number',
                'government_source',
                'effective_date',
                'affected_products',
                'technical_explanation',
                'related_service_paths',
            ]);
        });
    }
};
