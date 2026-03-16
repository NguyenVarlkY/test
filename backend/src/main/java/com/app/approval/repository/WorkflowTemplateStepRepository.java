package com.app.approval.repository;

import com.app.approval.entity.WorkflowTemplate;
import com.app.approval.entity.WorkflowTemplateStep;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface WorkflowTemplateStepRepository extends JpaRepository<WorkflowTemplateStep, UUID> {
    List<WorkflowTemplateStep> findByTemplateOrderByStepOrderAsc(WorkflowTemplate template);

    @Query("SELECT s FROM WorkflowTemplateStep s LEFT JOIN FETCH s.department WHERE s.template = :template ORDER BY s.stepOrder ASC")
    List<WorkflowTemplateStep> findByTemplateOrderByStepOrderAscWithDepartment(@Param("template") WorkflowTemplate template);

    long countByTemplate(WorkflowTemplate template);
}

