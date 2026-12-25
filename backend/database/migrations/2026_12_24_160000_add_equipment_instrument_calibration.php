<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('equipment_instruments', function (Blueprint $table) {
            $table->string('calibration_status', 40)->nullable()->after('availability');
            $table->string('calibration_source', 190)->nullable()->after('calibration_status');
            $table->date('calibration_date')->nullable()->after('calibration_source');
            $table->text('calibration_details')->nullable()->after('calibration_date');
        });
    }

    public function down(): void
    {
        Schema::table('equipment_instruments', function (Blueprint $table) {
            $table->dropColumn(['calibration_status', 'calibration_source', 'calibration_date', 'calibration_details']);
        });
    }
};
