<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('equipment_instruments', function (Blueprint $table) {
            $table->string('image_alt', 190)->nullable()->after('images');
        });
    }

    public function down(): void
    {
        Schema::table('equipment_instruments', function (Blueprint $table) {
            $table->dropColumn('image_alt');
        });
    }
};
